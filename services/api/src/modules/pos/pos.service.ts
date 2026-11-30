import {
  POSCheckoutType,
  POSTerminalStatus,
  POSSessionStatus,
  POSTerminalPublic,
  POSSessionPublic,
  POSCheckoutPublic,
  POSProductLookupItem,
  POSCalculateCartInput,
  POSCartCalculationResult,
  POSCheckoutInput,
  POSReceiptPublic,
  POSSummaryReport,
  POSDailyReport,
  SalePaymentType,
  ProductStatus
} from '@techytally/contracts';
import { POSTerminalModel, IPOSTerminalDocument } from './pos-terminal.model';
import { POSSessionModel, IPOSSessionDocument } from './pos-session.model';
import { POSCheckoutModel } from './pos-checkout.model';
import { ProductModel } from '../inventory/product.model';
import { StockItemModel } from '../inventory/stock-item.model';
import { StockLocationModel } from '../inventory/stock-location.model';
import { ContactModel } from '../contacts/contact.model';
import { BusinessModel } from '../businesses/business.model';
import { SalesService } from '../sales/sales.service';
import { databaseManager } from '../../database/connection';
import { AuditService } from '../audit/audit.service';
import { Money } from '../../shared/money';

function getDhakaDateBounds(dateStr?: string): { start: Date; end: Date } {
  const base = dateStr ? new Date(`${dateStr}T00:00:00+06:00`) : new Date();
  const dhakaTime = new Date(base.getTime() + 6 * 3600 * 1000);
  const year = dhakaTime.getUTCFullYear();
  const month = String(dhakaTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dhakaTime.getUTCDate()).padStart(2, '0');

  const start = new Date(`${year}-${month}-${day}T00:00:00.000+06:00`);
  const end = new Date(`${year}-${month}-${day}T23:59:59.999+06:00`);
  return { start, end };
}

export class POSService {
  /**
   * Fast Product Lookup by SKU, Barcode, Name or Category.
   */
  public static async searchProducts(
    businessPublicId: string,
    options: {
      query?: string;
      categoryPublicId?: string;
      limit?: number;
    }
  ): Promise<POSProductLookupItem[]> {
    const filter: Record<string, unknown> = {
      businessPublicId,
      status: { $ne: ProductStatus.ARCHIVED }
    };

    if (options.categoryPublicId) {
      filter.categoryPublicId = options.categoryPublicId;
    }

    if (options.query && options.query.trim().length > 0) {
      const q = options.query.trim();
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { sku: { $regex: `^${escaped}$`, $options: 'i' } },
        { barcode: { $regex: `^${escaped}$`, $options: 'i' } },
        { name: regex },
        { nameBn: regex },
        { sku: regex },
        { barcode: regex }
      ];
    }

    const limit = Math.min(options.limit || 50, 100);
    const products = await ProductModel.find(filter)
      .sort({ updatedAt: -1 })
      .limit(limit);

    // Resolve stock availability for each product
    const items: POSProductLookupItem[] = await Promise.all(
      products.map(async (p) => {
        let availableStock = 999999;
        if (p.trackInventory && p.productType === 'PHYSICAL') {
          const stockItems = await StockItemModel.find({
            businessPublicId,
            productPublicId: p.publicId
          });
          availableStock = stockItems.reduce((acc, si) => acc + si.currentQuantity, 0);
        }

        const isLowStock =
          p.trackInventory &&
          p.productType === 'PHYSICAL' &&
          availableStock <= p.lowStockThreshold;

        return {
          id: p.publicId,
          name: p.name,
          nameBn: p.nameBn || null,
          sku: p.sku,
          barcode: p.barcode || null,
          sellingPriceMinor: p.sellingPriceMinor,
          unit: p.unit,
          availableStock,
          productType: p.productType,
          status: p.status,
          lowStockThreshold: p.lowStockThreshold,
          isLowStock
        };
      })
    );

    return items;
  }

  /**
   * Smart Cart Calculation without mutating database state.
   */
  public static async calculateCart(
    businessPublicId: string,
    input: POSCalculateCartInput
  ): Promise<POSCartCalculationResult> {
    const warnings: string[] = [];
    let isValid = true;
    let subtotalMinor = 0;

    const lineResults = await Promise.all(
      input.lineItems.map(async (item) => {
        let productName = item.productName || 'Custom Item';
        let sku = item.sku || null;
        let unit = item.unit || 'PIECE';
        let unitPriceMinor = item.unitPriceMinor ?? 0;
        let availableStock: number | undefined;

        if (item.productPublicId) {
          const product = await ProductModel.findOne({
            businessPublicId,
            publicId: item.productPublicId
          });

          if (!product) {
            isValid = false;
            warnings.push(`Product ${item.productPublicId} not found in this business.`);
          } else if (product.status === ProductStatus.ARCHIVED || product.status === ProductStatus.INACTIVE) {
            isValid = false;
            warnings.push(`Product '${product.name}' is ${product.status} and cannot be sold.`);
          } else {
            productName = product.name;
            sku = product.sku;
            unit = product.unit;
            unitPriceMinor = item.unitPriceMinor ?? product.sellingPriceMinor;

            if (product.trackInventory && product.productType === 'PHYSICAL') {
              const stockItems = await StockItemModel.find({
                businessPublicId,
                productPublicId: product.publicId
              });
              availableStock = stockItems.reduce((acc, si) => acc + si.currentQuantity, 0);

              if (availableStock < item.quantity) {
                isValid = false;
                warnings.push(
                  `Insufficient stock for '${product.name}'. Required: ${item.quantity}, Available: ${availableStock}.`
                );
              }
            }
          }
        }

        Money.assertValidMinorUnit(unitPriceMinor, 'Unit price');
        if (item.quantity <= 0) {
          isValid = false;
          warnings.push(`Quantity for '${productName}' must be greater than zero.`);
        }

        const lineDiscountMinor = item.lineDiscountMinor || 0;
        Money.assertValidMinorUnit(lineDiscountMinor, 'Line discount');

        const lineSubtotal = Math.round(item.quantity * unitPriceMinor);
        const lineTotalMinor = Math.max(0, lineSubtotal - lineDiscountMinor);
        subtotalMinor += lineTotalMinor;

        return {
          productPublicId: item.productPublicId || null,
          productName,
          sku,
          quantity: item.quantity,
          unit,
          unitPriceMinor,
          lineDiscountMinor,
          lineTaxMinor: 0,
          lineTotalMinor,
          availableStock
        };
      })
    );

    const discountMinor = input.discountMinor || 0;
    Money.assertValidMinorUnit(discountMinor, 'Order discount');
    const taxMinor = 0;
    const totalMinor = Math.max(0, subtotalMinor - discountMinor + taxMinor);

    let amountTenderedMinor = input.amountTenderedMinor || 0;
    let amountAllocatedMinor = 0;
    let outstandingMinor = totalMinor;
    let changeDueMinor = 0;

    const paymentType = input.paymentType || POSCheckoutType.CASH;

    if (paymentType === POSCheckoutType.CASH) {
      if (input.amountTenderedMinor != null) {
        amountTenderedMinor = input.amountTenderedMinor;
        if (amountTenderedMinor >= totalMinor) {
          amountAllocatedMinor = totalMinor;
          changeDueMinor = amountTenderedMinor - totalMinor;
          outstandingMinor = 0;
        } else {
          amountAllocatedMinor = amountTenderedMinor;
          outstandingMinor = totalMinor - amountAllocatedMinor;
          warnings.push('Tendered cash is less than grand total.');
        }
      } else {
        amountTenderedMinor = totalMinor;
        amountAllocatedMinor = totalMinor;
        outstandingMinor = 0;
        changeDueMinor = 0;
      }
    } else if (paymentType === POSCheckoutType.PARTIAL) {
      amountTenderedMinor = input.amountTenderedMinor || 0;
      amountAllocatedMinor = Math.min(amountTenderedMinor, totalMinor);
      outstandingMinor = Math.max(0, totalMinor - amountAllocatedMinor);
      changeDueMinor = 0;
      if (!input.customerPublicId) {
        isValid = false;
        warnings.push('Partially paid checkout requires a customer.');
      }
    } else if (paymentType === POSCheckoutType.CREDIT) {
      amountTenderedMinor = 0;
      amountAllocatedMinor = 0;
      outstandingMinor = totalMinor;
      changeDueMinor = 0;
      if (!input.customerPublicId) {
        isValid = false;
        warnings.push('Credit checkout requires a customer.');
      }
    } else if (paymentType === POSCheckoutType.BANK) {
      amountTenderedMinor = totalMinor;
      amountAllocatedMinor = totalMinor;
      outstandingMinor = 0;
      changeDueMinor = 0;
    }

    return {
      lineItems: lineResults,
      subtotalMinor,
      discountMinor,
      taxMinor,
      totalMinor,
      amountTenderedMinor,
      amountAllocatedMinor,
      outstandingMinor,
      changeDueMinor,
      isValid,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }

  /**
   * Atomic POS Checkout Orchestration.
   */
  public static async checkout(
    businessPublicId: string,
    cashierUserId: string,
    input: POSCheckoutInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<POSCheckoutPublic> {
    return databaseManager.withTransaction(async (session) => {
      // 1. Idempotency Guard
      if (idempotencyKey) {
        const existingCheckout = await POSCheckoutModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingCheckout) {
          // Verify consistency of payload
          if (
            existingCheckout.checkoutType !== input.checkoutType ||
            existingCheckout.lineItems.length !== input.lineItems.length
          ) {
            throw new Error(
              'IDEMPOTENCY_CONFLICT: Idempotency key reused with different checkout parameters.'
            );
          }
          return existingCheckout.toPublic();
        }
      }

      // 2. Validate Terminal & Session
      let terminalName: string | null = null;
      let terminalDoc: IPOSTerminalDocument | null = null;
      if (input.terminalPublicId) {
        terminalDoc = await POSTerminalModel.findOne(
          { businessPublicId, publicId: input.terminalPublicId },
          null,
          { session }
        );
        if (!terminalDoc) {
          throw new Error(`TERMINAL_NOT_FOUND: POS Terminal ${input.terminalPublicId} not found.`);
        }
        if (terminalDoc.status !== POSTerminalStatus.ACTIVE) {
          throw new Error(`TERMINAL_INACTIVE: Terminal '${terminalDoc.terminalName}' is inactive.`);
        }
        terminalName = terminalDoc.terminalName;
      }

      let sessionDoc: IPOSSessionDocument | null = null;
      if (input.sessionPublicId) {
        sessionDoc = await POSSessionModel.findOne(
          { businessPublicId, publicId: input.sessionPublicId },
          null,
          { session }
        );
        if (!sessionDoc || sessionDoc.status !== POSSessionStatus.OPEN) {
          throw new Error(
            `SESSION_CLOSED: POS session ${input.sessionPublicId} is closed or not found.`
          );
        }
      }

      // 3. Validate Customer
      let customerName: string | null = null;
      if (input.customerPublicId) {
        const contact = await ContactModel.findOne(
          { businessPublicId, publicId: input.customerPublicId },
          null,
          { session }
        );
        if (!contact) {
          throw new Error(
            `CUSTOMER_NOT_FOUND: Customer ${input.customerPublicId} does not exist in this business.`
          );
        }
        if (contact.status === 'archived') {
          throw new Error(`CUSTOMER_ARCHIVED: Customer ${contact.displayName} is archived.`);
        }
        customerName = contact.displayName;
      } else if (
        input.checkoutType === POSCheckoutType.CREDIT ||
        input.checkoutType === POSCheckoutType.PARTIAL
      ) {
        throw new Error(
          'CUSTOMER_REQUIRED: Credit and partially paid checkouts require a customer contact.'
        );
      }

      // 4. Resolve Default Stock Location
      let defaultLocation = await StockLocationModel.findOne(
        { businessPublicId, isDefault: true },
        null,
        { session }
      );
      if (!defaultLocation) {
        defaultLocation = await StockLocationModel.findOne(
          { businessPublicId, code: 'MAIN' },
          null,
          { session }
        );
      }
      if (!defaultLocation) {
        defaultLocation = new StockLocationModel({
          businessPublicId,
          name: 'Main Store',
          code: 'MAIN',
          isDefault: true,
          status: 'ACTIVE'
        });
        await defaultLocation.save({ session });
      }

      // 5. Enrich Line Items and Validate Stock
      if (!input.lineItems || input.lineItems.length === 0) {
        throw new Error('CART_EMPTY: Checkout requires at least one line item.');
      }

      let subtotalMinor = 0;
      const enrichedLines = await Promise.all(
        input.lineItems.map(async (item) => {
          if (item.quantity <= 0) {
            throw new Error('INVALID_QUANTITY: Line item quantity must be greater than zero.');
          }

          let productName = item.productName;
          let sku = item.sku || null;
          let unit = item.unit || 'PIECE';
          let unitPriceMinor = item.unitPriceMinor ?? 0;

          if (item.productPublicId) {
            const product = await ProductModel.findOne(
              { businessPublicId, publicId: item.productPublicId },
              null,
              { session }
            );

            if (!product) {
              throw new Error(`PRODUCT_NOT_FOUND: Product ${item.productPublicId} not found.`);
            }
            if (product.status === ProductStatus.ARCHIVED || product.status === ProductStatus.INACTIVE) {
              throw new Error(`PRODUCT_INACTIVE: Product '${product.name}' is ${product.status}.`);
            }

            productName = product.name;
            sku = product.sku;
            unit = product.unit;
            unitPriceMinor = item.unitPriceMinor ?? product.sellingPriceMinor;

            // Check stock availability
            if (product.trackInventory && product.productType === 'PHYSICAL') {
              const stockItem = await StockItemModel.findOne(
                {
                  businessPublicId,
                  productPublicId: product.publicId,
                  locationPublicId: defaultLocation.publicId
                },
                null,
                { session }
              );

              const available = stockItem?.currentQuantity ?? 0;
              if (!stockItem || available < item.quantity) {
                throw new Error(
                  `INSUFFICIENT_STOCK: Insufficient stock for product '${product.name}'. Required: ${item.quantity} ${product.unit}, Available: ${available} ${product.unit}.`
                );
              }
            }
          } else {
            if (!productName || productName.trim().length === 0) {
              throw new Error('LINE_ITEM_NAME_REQUIRED: Non-catalog line items require a name.');
            }
          }

          Money.assertValidMinorUnit(unitPriceMinor, 'Unit price');
          const lineDiscountMinor = item.lineDiscountMinor || 0;
          Money.assertValidMinorUnit(lineDiscountMinor, 'Line discount');

          const lineSubtotal = Math.round(item.quantity * unitPriceMinor);
          const lineTotalMinor = Math.max(0, lineSubtotal - lineDiscountMinor);
          subtotalMinor += lineTotalMinor;

          return {
            productPublicId: item.productPublicId || null,
            productName: productName!,
            sku,
            quantity: item.quantity,
            unit,
            unitPriceMinor,
            lineDiscountMinor,
            lineTaxMinor: 0,
            lineTotalMinor
          };
        })
      );

      const discountMinor = input.discountMinor || 0;
      Money.assertValidMinorUnit(discountMinor, 'Order discount');
      const taxMinor = 0;
      const totalMinor = Math.max(0, subtotalMinor - discountMinor + taxMinor);

      let paidMinor = 0;
      let changeDueMinor = 0;
      let outstandingMinor = totalMinor;

      // 6. Handle Payment Types & Tolerances
      if (input.checkoutType === POSCheckoutType.CASH) {
        if (input.amountTenderedMinor != null && input.amountTenderedMinor < totalMinor) {
          throw new Error(
            'INVALID_TENDERED_AMOUNT: Tendered cash is less than grand total. Use PARTIAL checkout for split payments.'
          );
        }
        paidMinor = totalMinor;
        changeDueMinor = (input.amountTenderedMinor ?? totalMinor) - totalMinor;
        outstandingMinor = 0;
      } else if (input.checkoutType === POSCheckoutType.CREDIT) {
        paidMinor = 0;
        changeDueMinor = 0;
        outstandingMinor = totalMinor;
      } else if (input.checkoutType === POSCheckoutType.PARTIAL) {
        if (!input.amountTenderedMinor || input.amountTenderedMinor <= 0) {
          throw new Error('INVALID_TENDERED_AMOUNT: Partial payment requires a positive cash amount.');
        }
        if (input.amountTenderedMinor >= totalMinor) {
          throw new Error(
            'INVALID_TENDERED_AMOUNT: Tendered amount covers full total. Use CASH checkout type.'
          );
        }
        paidMinor = input.amountTenderedMinor;
        changeDueMinor = 0;
        outstandingMinor = totalMinor - paidMinor;
      } else if (input.checkoutType === POSCheckoutType.BANK) {
        paidMinor = totalMinor;
        changeDueMinor = 0;
        outstandingMinor = 0;
      }

      // 7. Authoritative Sales Invoice Creation & Posting
      // Exactly ONE authoritative sale is posted via SalesService
      const invoiceLineItems = enrichedLines.map((l) => ({
        productPublicId: l.productPublicId || undefined,
        productName: l.productName,
        sku: l.sku || undefined,
        quantity: l.quantity,
        unit: l.unit,
        unitPriceMinor: l.unitPriceMinor,
        lineDiscountMinor: l.lineDiscountMinor
      }));

      let invoice;
      if (input.checkoutType === POSCheckoutType.CASH) {
        invoice = await SalesService.createSalesInvoice(
          businessPublicId,
          cashierUserId,
          {
            customerPublicId: input.customerPublicId || undefined,
            paymentType: SalePaymentType.CASH,
            lineItems: invoiceLineItems,
            discountMinor,
            description: input.notes || 'POS Cash Sale',
            issueImmediately: true,
            invoiceDate: input.transactionDate || undefined
          },
          idempotencyKey ? `pos_sinv_${idempotencyKey}` : undefined,
          auditMetadata,
          session
        );
      } else if (input.checkoutType === POSCheckoutType.CREDIT) {
        invoice = await SalesService.createSalesInvoice(
          businessPublicId,
          cashierUserId,
          {
            customerPublicId: input.customerPublicId!,
            paymentType: SalePaymentType.CREDIT,
            lineItems: invoiceLineItems,
            discountMinor,
            description: input.notes || 'POS Credit Sale',
            issueImmediately: true,
            invoiceDate: input.transactionDate || undefined
          },
          idempotencyKey ? `pos_sinv_${idempotencyKey}` : undefined,
          auditMetadata,
          session
        );
      } else if (input.checkoutType === POSCheckoutType.PARTIAL) {
        // Create Credit Invoice first
        invoice = await SalesService.createSalesInvoice(
          businessPublicId,
          cashierUserId,
          {
            customerPublicId: input.customerPublicId!,
            paymentType: SalePaymentType.CREDIT,
            lineItems: invoiceLineItems,
            discountMinor,
            description: input.notes || 'POS Partial Sale',
            issueImmediately: true,
            invoiceDate: input.transactionDate || undefined
          },
          idempotencyKey ? `pos_sinv_${idempotencyKey}` : undefined,
          auditMetadata,
          session
        );

        // Record immediate cash collection against invoice
        invoice = await SalesService.recordPayment(
          businessPublicId,
          invoice.publicId,
          cashierUserId,
          {
            amountMinor: paidMinor,
            paymentMethod: 'CASH',
            description: `POS Partial Cash Receipt (${invoice.invoiceNumber})`
          },
          idempotencyKey ? `pos_pay_${idempotencyKey}` : undefined,
          auditMetadata,
          session
        );
      } else if (input.checkoutType === POSCheckoutType.BANK) {
        // Create Credit Invoice first, then pay with BANK
        invoice = await SalesService.createSalesInvoice(
          businessPublicId,
          cashierUserId,
          {
            customerPublicId: input.customerPublicId || undefined,
            paymentType: SalePaymentType.CREDIT,
            lineItems: invoiceLineItems,
            discountMinor,
            description: input.notes || 'POS Bank Sale',
            issueImmediately: true,
            invoiceDate: input.transactionDate || undefined
          },
          idempotencyKey ? `pos_sinv_${idempotencyKey}` : undefined,
          auditMetadata,
          session
        );

        invoice = await SalesService.recordPayment(
          businessPublicId,
          invoice.publicId,
          cashierUserId,
          {
            amountMinor: totalMinor,
            paymentMethod: 'BANK',
            description: `POS Bank Payment Receipt (${invoice.invoiceNumber})`
          },
          idempotencyKey ? `pos_pay_${idempotencyKey}` : undefined,
          auditMetadata,
          session
        );
      }

      // 8. Create POS Checkout Record
      const receiptNumber = `RCP-${invoice!.invoiceNumber}`;

      const posCheckout = new POSCheckoutModel({
        businessPublicId,
        terminalPublicId: input.terminalPublicId || null,
        terminalName,
        sessionPublicId: input.sessionPublicId || null,
        salesInvoicePublicId: invoice!.publicId,
        invoiceNumber: invoice!.invoiceNumber,
        receiptNumber,
        customerPublicId: input.customerPublicId || null,
        customerName,
        cashierPublicId: cashierUserId,
        cashierName: null,
        checkoutType: input.checkoutType,
        paymentStatus: invoice!.paymentStatus,
        transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
        idempotencyKey: idempotencyKey || undefined,
        subtotalMinor,
        discountMinor,
        taxMinor,
        totalMinor,
        paidMinor,
        changeDueMinor,
        outstandingMinor,
        lineItems: enrichedLines,
        auditMetadata
      });

      await posCheckout.save({ session });

      // 9. Update Session Counters if active session
      if (sessionDoc) {
        sessionDoc.salesCount += 1;
        if (input.checkoutType === POSCheckoutType.CASH) {
          sessionDoc.cashSalesMinor += totalMinor;
        } else if (input.checkoutType === POSCheckoutType.CREDIT) {
          sessionDoc.creditSalesMinor += totalMinor;
        } else if (input.checkoutType === POSCheckoutType.PARTIAL) {
          sessionDoc.partialSalesMinor += totalMinor;
        }
        sessionDoc.totalCollectedMinor += paidMinor;
        sessionDoc.totalSalesMinor += totalMinor;
        await sessionDoc.save({ session });
      }

      // 10. Audit Record
      await AuditService.record({
        eventType: 'POS.CHECKOUT_COMPLETED',
        actor: { userId: cashierUserId },
        target: {
          businessId: businessPublicId,
          entityType: 'POSCheckout',
          entityId: posCheckout.publicId
        },
        details: {
          receiptNumber,
          invoiceNumber: invoice!.invoiceNumber,
          totalMinor,
          paidMinor,
          checkoutType: input.checkoutType,
          terminalPublicId: input.terminalPublicId || null
        },
        status: 'SUCCESS'
      });

      return posCheckout.toPublic();
    });
  }

  /**
   * Get Receipt Details.
   */
  public static async getReceipt(
    businessPublicId: string,
    receiptRef: string
  ): Promise<POSReceiptPublic> {
    const checkout = await POSCheckoutModel.findOne({
      businessPublicId,
      $or: [
        { publicId: receiptRef },
        { receiptNumber: receiptRef },
        { salesInvoicePublicId: receiptRef }
      ]
    });

    if (!checkout) {
      throw new Error(`RECEIPT_NOT_FOUND: POS Receipt for ref '${receiptRef}' not found.`);
    }

    const business = await BusinessModel.findOne({ publicId: businessPublicId });
    const businessName = business?.name || 'techyTally Retail';
    const businessPhone = business?.phone || null;
    const businessAddress = business?.address || null;
    const currency = business?.currency || 'BDT';

    return {
      receiptNumber: checkout.receiptNumber,
      invoiceNumber: checkout.invoiceNumber,
      businessName,
      businessPhone,
      businessAddress,
      terminalName: checkout.terminalName || 'Main Counter',
      cashierName: checkout.cashierName || 'Cashier',
      transactionDateTime: checkout.transactionDate.toISOString(),
      customerName: checkout.customerName || null,
      lineItems: checkout.lineItems,
      subtotalMinor: checkout.subtotalMinor,
      discountMinor: checkout.discountMinor,
      taxMinor: checkout.taxMinor,
      grandTotalMinor: checkout.totalMinor,
      paidMinor: checkout.paidMinor,
      changeDueMinor: checkout.changeDueMinor,
      outstandingMinor: checkout.outstandingMinor,
      checkoutType: checkout.checkoutType,
      currency
    };
  }

  /**
   * Terminal Management.
   */
  public static async createTerminal(
    businessPublicId: string,
    userId: string,
    input: { terminalName: string; locationPublicId?: string | null }
  ): Promise<POSTerminalPublic> {
    const existing = await POSTerminalModel.findOne({
      businessPublicId,
      terminalName: input.terminalName.trim()
    });
    if (existing) {
      throw new Error(
        `TERMINAL_EXISTS: A terminal named '${input.terminalName.trim()}' already exists in this business.`
      );
    }

    const terminal = new POSTerminalModel({
      businessPublicId,
      terminalName: input.terminalName.trim(),
      locationPublicId: input.locationPublicId || null,
      status: POSTerminalStatus.ACTIVE,
      createdBy: userId
    });
    await terminal.save();
    return terminal.toPublic();
  }

  public static async listTerminals(businessPublicId: string): Promise<POSTerminalPublic[]> {
    const terminals = await POSTerminalModel.find({ businessPublicId }).sort({ createdAt: 1 });
    return terminals.map((t) => t.toPublic());
  }

  public static async getTerminal(
    businessPublicId: string,
    terminalPublicId: string
  ): Promise<POSTerminalPublic> {
    const terminal = await POSTerminalModel.findOne({
      businessPublicId,
      publicId: terminalPublicId
    });
    if (!terminal) {
      throw new Error(`TERMINAL_NOT_FOUND: Terminal ${terminalPublicId} not found.`);
    }
    return terminal.toPublic();
  }

  /**
   * Session Management.
   */
  public static async openSession(
    businessPublicId: string,
    cashierUserId: string,
    input: {
      terminalPublicId: string;
      openingNote?: string | null;
      cashboxSessionPublicId?: string | null;
    }
  ): Promise<POSSessionPublic> {
    // Verify terminal
    const terminal = await POSTerminalModel.findOne({
      businessPublicId,
      publicId: input.terminalPublicId
    });
    if (!terminal) {
      throw new Error(`TERMINAL_NOT_FOUND: Terminal ${input.terminalPublicId} not found.`);
    }
    if (terminal.status !== POSTerminalStatus.ACTIVE) {
      throw new Error(`TERMINAL_INACTIVE: Terminal '${terminal.terminalName}' is inactive.`);
    }

    // Check if there is already an open session for this cashier on this terminal
    const activeSession = await POSSessionModel.findOne({
      businessPublicId,
      terminalPublicId: input.terminalPublicId,
      cashierPublicId: cashierUserId,
      status: POSSessionStatus.OPEN
    });
    if (activeSession) {
      return activeSession.toPublic();
    }

    const session = new POSSessionModel({
      businessPublicId,
      terminalPublicId: input.terminalPublicId,
      terminalName: terminal.terminalName,
      cashierPublicId: cashierUserId,
      status: POSSessionStatus.OPEN,
      openedAt: new Date(),
      openingNote: input.openingNote?.trim() || null,
      cashboxSessionPublicId: input.cashboxSessionPublicId || null,
      salesCount: 0,
      cashSalesMinor: 0,
      creditSalesMinor: 0,
      partialSalesMinor: 0,
      totalCollectedMinor: 0,
      totalSalesMinor: 0
    });
    await session.save();
    return session.toPublic();
  }

  public static async closeSession(
    businessPublicId: string,
    sessionPublicId: string,
    _cashierUserId: string,
    input: { closingNote?: string | null }
  ): Promise<POSSessionPublic> {
    const session = await POSSessionModel.findOne({
      businessPublicId,
      publicId: sessionPublicId
    });
    if (!session) {
      throw new Error(`SESSION_NOT_FOUND: Session ${sessionPublicId} not found.`);
    }
    if (session.status === POSSessionStatus.CLOSED) {
      return session.toPublic();
    }

    session.status = POSSessionStatus.CLOSED;
    session.closedAt = new Date();
    session.closingNote = input.closingNote?.trim() || null;
    await session.save();

    return session.toPublic();
  }

  public static async getActiveSession(
    businessPublicId: string,
    cashierUserId: string
  ): Promise<POSSessionPublic | null> {
    const session = await POSSessionModel.findOne({
      businessPublicId,
      cashierPublicId: cashierUserId,
      status: POSSessionStatus.OPEN
    }).sort({ openedAt: -1 });

    return session ? session.toPublic() : null;
  }

  public static async listSessions(
    businessPublicId: string,
    options: { terminalPublicId?: string; status?: POSSessionStatus; limit?: number }
  ): Promise<POSSessionPublic[]> {
    const filter: Record<string, unknown> = { businessPublicId };
    if (options.terminalPublicId) filter.terminalPublicId = options.terminalPublicId;
    if (options.status) filter.status = options.status;

    const limit = Math.min(options.limit || 50, 100);
    const sessions = await POSSessionModel.find(filter).sort({ openedAt: -1 }).limit(limit);
    return sessions.map((s) => s.toPublic());
  }

  /**
   * POS Summary (Today's metrics in Dhaka timezone).
   */
  public static async getSummary(
    businessPublicId: string,
    dateStr?: string
  ): Promise<POSSummaryReport> {
    const { start, end } = getDhakaDateBounds(dateStr);

    const checkouts = await POSCheckoutModel.find({
      businessPublicId,
      transactionDate: { $gte: start, $lte: end }
    });

    let todayTotalSalesMinor = 0;
    let todaySalesCount = checkouts.length;
    let todayCashSalesMinor = 0;
    let todayCreditSalesMinor = 0;
    let todayPartialSalesMinor = 0;
    let todayCollectedMinor = 0;
    let todayOutstandingMinor = 0;

    for (const c of checkouts) {
      todayTotalSalesMinor += c.totalMinor;
      if (c.checkoutType === POSCheckoutType.CASH) {
        todayCashSalesMinor += c.totalMinor;
      } else if (c.checkoutType === POSCheckoutType.CREDIT) {
        todayCreditSalesMinor += c.totalMinor;
      } else if (c.checkoutType === POSCheckoutType.PARTIAL) {
        todayPartialSalesMinor += c.totalMinor;
      }
      todayCollectedMinor += c.paidMinor;
      todayOutstandingMinor += c.outstandingMinor;
    }

    return {
      todayTotalSalesMinor,
      todaySalesCount,
      todayCashSalesMinor,
      todayCreditSalesMinor,
      todayPartialSalesMinor,
      todayCollectedMinor,
      todayOutstandingMinor
    };
  }

  /**
   * Daily POS Report.
   */
  public static async getDailyReport(
    businessPublicId: string,
    options: { startDate?: string; endDate?: string }
  ): Promise<POSDailyReport> {
    const { start } = getDhakaDateBounds(options.startDate);
    const { end } = getDhakaDateBounds(options.endDate || options.startDate);

    const checkouts = await POSCheckoutModel.find({
      businessPublicId,
      transactionDate: { $gte: start, $lte: end }
    });

    const summary: POSSummaryReport = {
      todayTotalSalesMinor: 0,
      todaySalesCount: checkouts.length,
      todayCashSalesMinor: 0,
      todayCreditSalesMinor: 0,
      todayPartialSalesMinor: 0,
      todayCollectedMinor: 0,
      todayOutstandingMinor: 0
    };

    const productMap = new Map<
      string,
      { productPublicId?: string | null; productName: string; quantitySold: number; totalRevenueMinor: number }
    >();
    const cashierMap = new Map<
      string,
      { cashierPublicId: string; cashierName: string; salesCount: number; totalSalesMinor: number; cashCollectedMinor: number }
    >();
    const terminalMap = new Map<
      string,
      { terminalPublicId: string; terminalName: string; salesCount: number; totalSalesMinor: number }
    >();

    for (const c of checkouts) {
      summary.todayTotalSalesMinor += c.totalMinor;
      if (c.checkoutType === POSCheckoutType.CASH) {
        summary.todayCashSalesMinor += c.totalMinor;
      } else if (c.checkoutType === POSCheckoutType.CREDIT) {
        summary.todayCreditSalesMinor += c.totalMinor;
      } else if (c.checkoutType === POSCheckoutType.PARTIAL) {
        summary.todayPartialSalesMinor += c.totalMinor;
      }
      summary.todayCollectedMinor += c.paidMinor;
      summary.todayOutstandingMinor += c.outstandingMinor;

      // Product sales
      for (const line of c.lineItems) {
        const key = line.productPublicId || line.productName;
        const current = productMap.get(key) || {
          productPublicId: line.productPublicId || null,
          productName: line.productName,
          quantitySold: 0,
          totalRevenueMinor: 0
        };
        current.quantitySold += line.quantity;
        current.totalRevenueMinor += line.lineTotalMinor;
        productMap.set(key, current);
      }

      // Cashier sales
      const cashierKey = c.cashierPublicId;
      const cashierEntry = cashierMap.get(cashierKey) || {
        cashierPublicId: cashierKey,
        cashierName: c.cashierName || 'Cashier',
        salesCount: 0,
        totalSalesMinor: 0,
        cashCollectedMinor: 0
      };
      cashierEntry.salesCount += 1;
      cashierEntry.totalSalesMinor += c.totalMinor;
      cashierEntry.cashCollectedMinor += c.paidMinor;
      cashierMap.set(cashierKey, cashierEntry);

      // Terminal sales
      const terminalKey = c.terminalPublicId || 'unassigned';
      const terminalEntry = terminalMap.get(terminalKey) || {
        terminalPublicId: terminalKey,
        terminalName: c.terminalName || 'Main Counter',
        salesCount: 0,
        totalSalesMinor: 0
      };
      terminalEntry.salesCount += 1;
      terminalEntry.totalSalesMinor += c.totalMinor;
      terminalMap.set(terminalKey, terminalEntry);
    }

    const topSellingProducts = Array.from(productMap.values()).sort(
      (a, b) => b.totalRevenueMinor - a.totalRevenueMinor
    );
    const salesByCashier = Array.from(cashierMap.values());
    const salesByTerminal = Array.from(terminalMap.values());

    return {
      summary,
      topSellingProducts,
      salesByCashier,
      salesByTerminal
    };
  }

  /**
   * List Transactions with Filters & Search.
   */
  public static async listTransactions(
    businessPublicId: string,
    options: {
      startDate?: string;
      endDate?: string;
      terminalPublicId?: string;
      cashierPublicId?: string;
      customerPublicId?: string;
      checkoutType?: POSCheckoutType;
      paymentStatus?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<{ data: POSCheckoutPublic[]; total: number; page: number; limit: number }> {
    const filter: Record<string, unknown> = { businessPublicId };

    if (options.startDate || options.endDate) {
      const dateFilter: Record<string, Date> = {};
      if (options.startDate) {
        dateFilter.$gte = new Date(options.startDate);
      }
      if (options.endDate) {
        dateFilter.$lte = new Date(options.endDate);
      }
      filter.transactionDate = dateFilter;
    }

    if (options.terminalPublicId) filter.terminalPublicId = options.terminalPublicId;
    if (options.cashierPublicId) filter.cashierPublicId = options.cashierPublicId;
    if (options.customerPublicId) filter.customerPublicId = options.customerPublicId;
    if (options.checkoutType) filter.checkoutType = options.checkoutType;
    if (options.paymentStatus) filter.paymentStatus = options.paymentStatus;

    if (options.search && options.search.trim().length > 0) {
      const escaped = options.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { receiptNumber: regex },
        { invoiceNumber: regex },
        { customerName: regex }
      ];
    }

    const page = Math.max(options.page || 1, 1);
    const limit = Math.min(options.limit || 20, 100);
    const skip = (page - 1) * limit;

    const [checkouts, total] = await Promise.all([
      POSCheckoutModel.find(filter).sort({ transactionDate: -1 }).skip(skip).limit(limit),
      POSCheckoutModel.countDocuments(filter)
    ]);

    return {
      data: checkouts.map((c) => c.toPublic()),
      total,
      page,
      limit
    };
  }

  /**
   * Get single transaction by publicId.
   */
  public static async getTransaction(
    businessPublicId: string,
    transactionId: string
  ): Promise<POSCheckoutPublic> {
    const checkout = await POSCheckoutModel.findOne({
      businessPublicId,
      publicId: transactionId
    });
    if (!checkout) {
      throw new Error(`TRANSACTION_NOT_FOUND: POS transaction ${transactionId} not found.`);
    }
    return checkout.toPublic();
  }
}
