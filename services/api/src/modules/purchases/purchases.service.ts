import { ClientSession } from 'mongoose';
import {
  CurrencyCode,
  InvoiceStatus,
  InvoicePaymentStatus,
  PurchasePaymentType,
  StockMovementType,
  StockMovementStatus,
  JournalSourceType,
  KhataTransactionType,
  CashTransactionType,
  CreatePurchaseInvoiceInput,
  UpdatePurchaseInvoiceInput,
  RecordSupplierInvoicePaymentInput,
  PurchaseInvoicePublic,
  PurchasesSummaryPublic
} from '@techytally/contracts';
import { PurchaseInvoiceModel, IPurchaseInvoiceDocument } from './purchase-invoice.model';
import { InvoiceSequenceService } from '../invoices/invoice-sequence.service';
import { InvoiceCalculator } from '../invoices/invoice-calculator';
import { AccountingService } from '../accounting/accounting.service';
import { AccountModel } from '../accounting/account.model';
import { ContactModel } from '../contacts/contact.model';
import { ProductModel } from '../inventory/product.model';
import { StockItemModel } from '../inventory/stock-item.model';
import { StockLocationModel } from '../inventory/stock-location.model';
import { StockMovementModel } from '../inventory/stock-movement.model';
import { KhataTransactionModel } from '../khata/khata-transaction.model';
import { PaymentAllocationModel } from '../khata/payment-allocation.model';
import { CashVoucherModel } from '../cashbox/cash-voucher.model';
import { databaseManager } from '../../database/connection';
import { AuditService } from '../audit/audit.service';
import { Money, MoneyError } from '../../shared/money';

export class PurchasesService {
  /**
   * Helper to resolve account by code.
   */
  private static async getAccountByCode(
    businessPublicId: string,
    accountCode: string,
    session?: ClientSession
  ) {
    const acc = await AccountModel.findOne(
      { businessPublicId, accountCode },
      null,
      { session }
    );
    if (!acc) {
      throw new Error(`ACCOUNT_NOT_FOUND: Required account code ${accountCode} not provisioned for this business.`);
    }
    return acc;
  }

  /**
   * Create Draft or Issued Purchase Invoice.
   */
  public static async createPurchaseInvoice(
    businessPublicId: string,
    userId: string,
    input: CreatePurchaseInvoiceInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<PurchaseInvoicePublic> {
    return databaseManager.withTransaction(async (session) => {
      // 1. Idempotency Check
      if (idempotencyKey) {
        const existing = await PurchaseInvoiceModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Supplier if Credit Purchase or if provided
      let supplierName: string | null = null;
      if (input.supplierPublicId) {
        const contact = await ContactModel.findOne(
          { businessPublicId, publicId: input.supplierPublicId },
          null,
          { session }
        );
        if (!contact) {
          throw new Error(`SUPPLIER_NOT_FOUND: Supplier ${input.supplierPublicId} does not exist in this business.`);
        }
        if (contact.status === 'archived') {
          throw new Error(`SUPPLIER_ARCHIVED: Supplier ${contact.displayName} is archived.`);
        }
        supplierName = contact.displayName;
      } else if (input.paymentType === PurchasePaymentType.CREDIT) {
        throw new Error('SUPPLIER_REQUIRED: Credit purchases require a designated supplier contact.');
      }

      // 3. Resolve and Snapshot Line Items
      const enrichedLines = await Promise.all(
        input.lineItems.map(async (item) => {
          if (item.productPublicId) {
            const product = await ProductModel.findOne(
              { businessPublicId, publicId: item.productPublicId },
              null,
              { session }
            );
            if (!product) {
              throw new Error(`PRODUCT_NOT_FOUND: Product ${item.productPublicId} not found.`);
            }
            return {
              productPublicId: product.publicId,
              productName: item.productName || product.name,
              sku: item.sku || product.sku,
              quantity: item.quantity,
              unit: item.unit || product.unit,
              unitPriceMinor: item.unitPriceMinor ?? product.purchasePriceMinor,
              lineDiscountMinor: item.lineDiscountMinor || 0
            };
          } else {
            if (!item.productName || item.productName.trim().length === 0) {
              throw new Error('LINE_ITEM_NAME_REQUIRED: Non-stock line items require a productName.');
            }
            return {
              productPublicId: null,
              productName: item.productName.trim(),
              sku: item.sku || null,
              quantity: item.quantity,
              unit: item.unit || 'PIECE',
              unitPriceMinor: item.unitPriceMinor,
              lineDiscountMinor: item.lineDiscountMinor || 0
            };
          }
        })
      );

      // 4. Calculate Financial Totals safely
      const calcResult = InvoiceCalculator.calculateTotals(enrichedLines, input.discountMinor || 0);

      // 5. Generate Invoice Number
      const invoiceNumber = await InvoiceSequenceService.nextInvoiceNumber(
        businessPublicId,
        'PURCHASE',
        new Date().getFullYear(),
        session
      );

      // 6. Instantiate Invoice
      const invoice = new PurchaseInvoiceModel({
        businessPublicId,
        invoiceNumber,
        supplierPublicId: input.supplierPublicId || null,
        supplierName,
        supplierInvoiceReference: input.supplierInvoiceReference?.trim() || null,
        purchaseDate: input.purchaseDate ? new Date(input.purchaseDate) : new Date(),
        dueDate: input.dueDate ? new Date(input.dueDate) : new Date(),
        currency: input.currency || CurrencyCode.BDT,
        paymentType: input.paymentType,
        lineItems: calcResult.lineItems,
        subtotalMinor: calcResult.subtotalMinor,
        discountMinor: calcResult.discountMinor,
        taxMinor: calcResult.taxMinor,
        totalMinor: calcResult.totalMinor,
        paidMinor: 0,
        outstandingMinor: calcResult.totalMinor,
        invoiceStatus: InvoiceStatus.DRAFT,
        paymentStatus: InvoicePaymentStatus.UNPAID,
        description: input.description?.trim() || null,
        idempotencyKey: idempotencyKey || null,
        createdBy: userId,
        auditMetadata
      });

      await invoice.save({ session });

      // 7. If immediate issuance requested, issue within same atomic transaction
      if (input.issueImmediately) {
        await this.internalIssuePurchaseInvoice(invoice, userId, auditMetadata, session);
      }

      await AuditService.record({
        eventType: input.issueImmediately ? 'PURCHASES.INVOICE_ISSUED' : 'PURCHASES.INVOICE_CREATED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'PurchaseInvoice',
          entityId: invoice.publicId
        },
        details: {
          invoiceNumber: invoice.invoiceNumber,
          totalMinor: invoice.totalMinor,
          paymentType: invoice.paymentType,
          status: invoice.invoiceStatus
        },
        status: 'SUCCESS'
      });

      return invoice.toPublic();
    });
  }

  /**
   * Internal helper to issue a purchase invoice atomically:
   * - Validates state transition DRAFT -> ISSUED.
   * - For physical stock items:
   *     - Increments stock quantity and recalculates Weighted Average Cost (WAC).
   *     - Creates authoritative StockMovement records (STOCK_RECEIPT).
   *     - Posts DR Inventory Asset (1200).
   * - For non-stock items (services, expenses):
   *     - Posts DR Operating Expenses (6000) or appropriate expense account.
   * - Credit Side:
   *     - If CASH: CR Cash on Hand (1000).
   *     - If CREDIT: CR Accounts Payable (2000).
   * - Integrates into Khata or Cashbox without duplicate posting.
   */
  public static async internalIssuePurchaseInvoice(
    invoice: IPurchaseInvoiceDocument,
    userId: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string },
    session?: ClientSession
  ): Promise<IPurchaseInvoiceDocument> {
    if (invoice.invoiceStatus !== InvoiceStatus.DRAFT) {
      throw new Error(`INVALID_STATE: Invoice is in state '${invoice.invoiceStatus}', only DRAFT invoices can be issued.`);
    }

    const businessPublicId = invoice.businessPublicId;

    // Accounts lookup
    const cashAccount = await this.getAccountByCode(businessPublicId, '1000', session);
    const apAccount = await this.getAccountByCode(businessPublicId, '2000', session);
    const inventoryAccount = await this.getAccountByCode(businessPublicId, '1200', session);
    const operatingExpensesAccount = await this.getAccountByCode(businessPublicId, '6000', session);

    // Resolve default location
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

    // Segregate physical inventory items vs non-stock expense items
    let inventoryTotalMinor = 0;
    let expenseTotalMinor = 0;
    const movementReferences: string[] = [];

    for (const item of invoice.lineItems) {
      if (item.productPublicId) {
        const product = await ProductModel.findOne(
          { businessPublicId, publicId: item.productPublicId },
          null,
          { session }
        );

        if (product && product.trackInventory && product.productType === 'PHYSICAL') {
          inventoryTotalMinor += item.lineTotalMinor;

          // Retrieve or initialize stock item projection
          let stockItem = await StockItemModel.findOne(
            { businessPublicId, productPublicId: product.publicId, locationPublicId: defaultLocation.publicId },
            null,
            { session }
          );

          if (!stockItem) {
            stockItem = new StockItemModel({
              businessPublicId,
              productPublicId: product.publicId,
              locationPublicId: defaultLocation.publicId,
              currentQuantity: 0,
              totalValueMinor: 0,
              averageCostMinor: 0,
              totalQuantityIn: 0,
              totalQuantityOut: 0,
              lastMovementDate: new Date()
            });
          }

          // Weighted Average Cost (WAC) Update
          const newQuantity = stockItem.currentQuantity + item.quantity;
          const newTotalValueMinor = stockItem.totalValueMinor + item.lineTotalMinor;
          const newAverageCostMinor =
            newQuantity > 0 ? Math.floor(newTotalValueMinor / newQuantity) : 0;

          stockItem.currentQuantity = newQuantity;
          stockItem.totalValueMinor = newTotalValueMinor;
          stockItem.averageCostMinor = newAverageCostMinor;
          stockItem.totalQuantityIn += item.quantity;
          stockItem.lastMovementDate = new Date();
          await stockItem.save({ session });

          // Record authoritative StockMovement
          const movement = new StockMovementModel({
            businessPublicId,
            productPublicId: product.publicId,
            locationPublicId: defaultLocation.publicId,
            movementType: StockMovementType.STOCK_RECEIPT,
            quantityIn: item.quantity,
            quantityOut: 0,
            unit: product.unit,
            unitCostMinor: Math.round(item.lineTotalMinor / (item.quantity || 1)),
            totalCostMinor: item.lineTotalMinor,
            transactionDate: invoice.purchaseDate,
            sourceReference: `PUR-${invoice.invoiceNumber}`,
            status: StockMovementStatus.POSTED,
            reason: `Purchase Invoice ${invoice.invoiceNumber}`,
            createdBy: userId,
            auditMetadata
          });
          await movement.save({ session });
          movementReferences.push(movement.publicId);
        } else {
          expenseTotalMinor += item.lineTotalMinor;
        }
      } else {
        expenseTotalMinor += item.lineTotalMinor;
      }
    }

    // Allocate any header-level discount across inventory and expense if present
    if (invoice.discountMinor > 0) {
      // Net reduction
      const totalLinesGross = inventoryTotalMinor + expenseTotalMinor;
      if (totalLinesGross > 0) {
        const invRatio = inventoryTotalMinor / totalLinesGross;
        const discountInv = Math.round(invoice.discountMinor * invRatio);
        const discountExp = invoice.discountMinor - discountInv;
        inventoryTotalMinor = Math.max(0, inventoryTotalMinor - discountInv);
        expenseTotalMinor = Math.max(0, expenseTotalMinor - discountExp);
      }
    }

    // Double-Entry Journal Lines construction
    const journalLines: any[] = [];

    // DR Inventory Asset (1200)
    if (inventoryTotalMinor > 0) {
      journalLines.push({
        accountPublicId: inventoryAccount.publicId,
        debitAmount: inventoryTotalMinor,
        creditAmount: 0,
        description: `Inventory stock receipt for purchase invoice ${invoice.invoiceNumber}`
      });
    }

    // DR Operating Expenses (6000)
    if (expenseTotalMinor > 0) {
      journalLines.push({
        accountPublicId: operatingExpensesAccount.publicId,
        debitAmount: expenseTotalMinor,
        creditAmount: 0,
        description: `Non-stock expense for purchase invoice ${invoice.invoiceNumber}`
      });
    }

    // CR Side: Accounts Payable (2000) or Cash on Hand (1000)
    const creditAccountId =
      invoice.paymentType === PurchasePaymentType.CASH ? cashAccount.publicId : apAccount.publicId;

    journalLines.push({
      accountPublicId: creditAccountId,
      debitAmount: 0,
      creditAmount: invoice.totalMinor,
      contactPublicId: invoice.paymentType === PurchasePaymentType.CREDIT ? invoice.supplierPublicId : null,
      description: `Payable/Cash for purchase invoice ${invoice.invoiceNumber}`
    });

    const purchaseJournal = await AccountingService.postJournal(
      {
        businessPublicId,
        transactionDate: invoice.purchaseDate,
        sourceType: JournalSourceType.PURCHASE,
        sourceReference: `PUR-${invoice.invoiceNumber}`,
        description: `Purchase Invoice ${invoice.invoiceNumber} (${invoice.paymentType})`,
        lines: journalLines,
        idempotencyKey: invoice.idempotencyKey ? `jrn_pur_${invoice.idempotencyKey}` : undefined,
        createdByUserPublicId: userId,
        auditMetadata
      },
      session
    );

    invoice.journalPublicId = purchaseJournal.id;
    invoice.inventoryMovementReferences = movementReferences;

    // Khata or Cashbox Integration
    if (invoice.paymentType === PurchasePaymentType.CREDIT && invoice.supplierPublicId) {
      // Record Khata Transaction for Supplier
      const contact = await ContactModel.findOne(
        { businessPublicId, publicId: invoice.supplierPublicId },
        null,
        { session }
      );

      if (contact) {
        const lastTx = await KhataTransactionModel.findOne({
          businessPublicId,
          contactPublicId: invoice.supplierPublicId
        })
          .sort({ entryNumber: -1 })
          .session(session || null);

        const nextEntryNumber = lastTx ? lastTx.entryNumber + 1 : 1;

        const khataTx = new KhataTransactionModel({
          businessPublicId,
          contactPublicId: invoice.supplierPublicId,
          journalPublicId: purchaseJournal.id,
          entryNumber: nextEntryNumber,
          transactionDate: invoice.purchaseDate,
          transactionType: KhataTransactionType.CREDIT_PURCHASE,
          description: `ক্রয় চালান #${invoice.invoiceNumber}`,
          amountMinor: invoice.totalMinor,
          moneyReceivedMinor: 0,
          moneyPaidMinor: 0,
          sourceReference: `PUR-${invoice.invoiceNumber}`,
          status: 'POSTED',
          createdByUserPublicId: userId,
          auditMetadata
        });
        await khataTx.save({ session });
        invoice.khataTransactionPublicId = khataTx.publicId;
      }

      invoice.paidMinor = 0;
      invoice.outstandingMinor = invoice.totalMinor;
      invoice.paymentStatus = InvoicePaymentStatus.UNPAID;
    } else if (invoice.paymentType === PurchasePaymentType.CASH) {
      // Direct Cash Purchase: creates Cashbox voucher atomically
      const contraAccountPublicId =
        inventoryTotalMinor > 0 ? inventoryAccount.publicId : operatingExpensesAccount.publicId;

      const cashVoucher = new CashVoucherModel({
        businessPublicId,
        sessionPublicId: null,
        journalEntryPublicId: purchaseJournal.id,
        type: CashTransactionType.EXPENSE,
        amountPoisha: invoice.totalMinor,
        cashAccountPublicId: cashAccount.publicId,
        contraAccountPublicId,
        description: `ক্রয় চালান #${invoice.invoiceNumber}`,
        receiptNumber: invoice.invoiceNumber,
        payeeOrPayerName: invoice.supplierName || 'Cash Supplier',
        transactionDate: invoice.purchaseDate,
        createdByUserPublicId: userId,
        isReversed: false,
        idempotencyKey: invoice.idempotencyKey ? `csh_${invoice.idempotencyKey}` : null,
        auditMetadata
      });
      await cashVoucher.save({ session });
      invoice.cashTransactionPublicId = cashVoucher.publicId;

      // Fully settled immediately
      invoice.paidMinor = invoice.totalMinor;
      invoice.outstandingMinor = 0;
      invoice.paymentStatus = InvoicePaymentStatus.PAID;
    }

    invoice.invoiceStatus = InvoiceStatus.ISSUED;
    invoice.issuedBy = userId;
    invoice.issuedAt = new Date();
    await invoice.save({ session });

    return invoice;
  }

  /**
   * Public endpoint method to issue a purchase invoice.
   */
  public static async issuePurchaseInvoice(
    businessPublicId: string,
    invoicePublicId: string,
    userId: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<PurchaseInvoicePublic> {
    return databaseManager.withTransaction(async (session) => {
      const invoice = await PurchaseInvoiceModel.findOne(
        { businessPublicId, publicId: invoicePublicId },
        null,
        { session }
      );
      if (!invoice) {
        throw new Error(`INVOICE_NOT_FOUND: Purchase invoice ${invoicePublicId} not found.`);
      }

      await this.internalIssuePurchaseInvoice(invoice, userId, auditMetadata, session);

      await AuditService.record({
        eventType: 'PURCHASES.INVOICE_ISSUED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'PurchaseInvoice',
          entityId: invoice.publicId
        },
        details: {
          invoiceNumber: invoice.invoiceNumber,
          totalMinor: invoice.totalMinor,
          paymentType: invoice.paymentType
        },
        status: 'SUCCESS'
      });

      return invoice.toPublic();
    });
  }

  /**
   * Record Supplier Payment against an Issued Purchase Invoice.
   */
  public static async recordPayment(
    businessPublicId: string,
    invoicePublicId: string,
    userId: string,
    input: RecordSupplierInvoicePaymentInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<PurchaseInvoicePublic> {
    return databaseManager.withTransaction(async (session) => {
      const invoice = await PurchaseInvoiceModel.findOne(
        { businessPublicId, publicId: invoicePublicId },
        null,
        { session }
      );
      if (!invoice) {
        throw new Error(`INVOICE_NOT_FOUND: Purchase invoice ${invoicePublicId} not found.`);
      }

      if (invoice.invoiceStatus !== InvoiceStatus.ISSUED) {
        throw new Error(`INVALID_STATE: Cannot record payment on invoice in '${invoice.invoiceStatus}' status.`);
      }

      Money.assertValidMinorUnit(input.amountMinor, 'payment amount');
      if (input.amountMinor <= 0) {
        throw new MoneyError('INVALID_AMOUNT', 'Payment amount must be greater than zero.');
      }

      if (input.amountMinor > invoice.outstandingMinor) {
        throw new MoneyError(
          'OVERPAYMENT_REJECTED',
          `Payment amount (${input.amountMinor}) exceeds invoice outstanding balance (${invoice.outstandingMinor}).`
        );
      }

      // Accounts lookup
      const targetCreditAccountCode = input.paymentMethod === 'BANK' ? '1010' : '1000';
      const creditAccount = await this.getAccountByCode(businessPublicId, targetCreditAccountCode, session);
      const apAccount = await this.getAccountByCode(businessPublicId, '2000', session);

      // Post Settlement Journal: DR AP / CR Cash/Bank
      const paymentJournal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
          sourceType: JournalSourceType.PAYMENT_MADE,
          sourceReference: `PAY-${invoice.invoiceNumber}`,
          description: input.description?.trim() || `Supplier payment for invoice ${invoice.invoiceNumber}`,
          lines: [
            {
              accountPublicId: apAccount.publicId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              contactPublicId: invoice.supplierPublicId || null,
              description: `Payable settlement for invoice ${invoice.invoiceNumber}`
            },
            {
              accountPublicId: creditAccount.publicId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              description: `Cash/Bank payout for invoice ${invoice.invoiceNumber}`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_pay_${idempotencyKey}` : undefined,
          createdByUserPublicId: userId,
          auditMetadata
        },
        session
      );

      // Update Invoice Balances
      invoice.paidMinor += input.amountMinor;
      invoice.outstandingMinor -= input.amountMinor;
      invoice.paymentStatus =
        invoice.outstandingMinor === 0
          ? InvoicePaymentStatus.PAID
          : InvoicePaymentStatus.PARTIALLY_PAID;

      await invoice.save({ session });

      // If supplier is associated, record Khata subledger entry and allocation
      if (invoice.supplierPublicId) {
        const contact = await ContactModel.findOne(
          { businessPublicId, publicId: invoice.supplierPublicId },
          null,
          { session }
        );

        if (contact) {
          const lastTx = await KhataTransactionModel.findOne({
            businessPublicId,
            contactPublicId: invoice.supplierPublicId
          })
            .sort({ entryNumber: -1 })
            .session(session || null);

          const nextEntryNumber = lastTx ? lastTx.entryNumber + 1 : 1;

          const paymentTx = new KhataTransactionModel({
            businessPublicId,
            contactPublicId: invoice.supplierPublicId,
            journalPublicId: paymentJournal.id,
            entryNumber: nextEntryNumber,
            transactionDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
            transactionType: KhataTransactionType.SUPPLIER_PAYMENT,
            description: input.description?.trim() || `সাপ্লায়ার পেমেন্ট (চালান #${invoice.invoiceNumber})`,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: 0,
            moneyPaidMinor: input.amountMinor,
            sourceReference: `PAY-${invoice.invoiceNumber}`,
            status: 'POSTED',
            createdByUserPublicId: userId,
            auditMetadata
          });
          await paymentTx.save({ session });

          // Payment Allocation Record
          if (invoice.khataTransactionPublicId) {
            const allocation = new PaymentAllocationModel({
              businessPublicId,
              contactPublicId: invoice.supplierPublicId,
              paymentTransactionPublicId: paymentTx.publicId,
              creditTransactionPublicId: invoice.khataTransactionPublicId,
              allocatedAmountMinor: input.amountMinor
            });
            await allocation.save({ session });
          }
        }
      }

      // If Cash payment, record in Cashbox as cash activity
      if (input.paymentMethod === 'CASH') {
        const cashVoucher = new CashVoucherModel({
          businessPublicId,
          sessionPublicId: null,
          journalEntryPublicId: paymentJournal.id,
          type: CashTransactionType.KHATA_PAYMENT,
          amountPoisha: input.amountMinor,
          cashAccountPublicId: creditAccount.publicId,
          contraAccountPublicId: apAccount.publicId,
          description: input.description?.trim() || `Supplier payout for invoice ${invoice.invoiceNumber}`,
          receiptNumber: input.receiptNumber || invoice.invoiceNumber,
          payeeOrPayerName: invoice.supplierName || 'Supplier',
          transactionDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
          createdByUserPublicId: userId,
          isReversed: false,
          idempotencyKey: idempotencyKey ? `csh_${idempotencyKey}` : null,
          auditMetadata
        });
        await cashVoucher.save({ session });
      }

      await AuditService.record({
        eventType: 'PURCHASES.PAYMENT_RECORDED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'PurchaseInvoice',
          entityId: invoice.publicId
        },
        details: {
          amountMinor: input.amountMinor,
          paidMinor: invoice.paidMinor,
          outstandingMinor: invoice.outstandingMinor,
          paymentStatus: invoice.paymentStatus
        },
        status: 'SUCCESS'
      });

      return invoice.toPublic();
    });
  }

  /**
   * Update DRAFT Purchase Invoice.
   */
  public static async updatePurchaseInvoice(
    businessPublicId: string,
    invoicePublicId: string,
    userId: string,
    input: UpdatePurchaseInvoiceInput,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<PurchaseInvoicePublic> {
    const invoice = await PurchaseInvoiceModel.findOne({ businessPublicId, publicId: invoicePublicId });
    if (!invoice) {
      throw new Error(`INVOICE_NOT_FOUND: Purchase invoice ${invoicePublicId} not found.`);
    }

    if (invoice.invoiceStatus !== InvoiceStatus.DRAFT) {
      throw new Error(`IMMUTABLE_INVOICE: Only DRAFT invoices can be updated. Status is '${invoice.invoiceStatus}'.`);
    }

    if (input.supplierPublicId !== undefined) {
      if (input.supplierPublicId) {
        const contact = await ContactModel.findOne({ businessPublicId, publicId: input.supplierPublicId });
        if (!contact) throw new Error(`SUPPLIER_NOT_FOUND: Supplier ${input.supplierPublicId} does not exist.`);
        invoice.supplierPublicId = contact.publicId;
        invoice.supplierName = contact.displayName;
      } else {
        if (invoice.paymentType === PurchasePaymentType.CREDIT) {
          throw new Error('SUPPLIER_REQUIRED: Credit purchases require a supplier contact.');
        }
        invoice.supplierPublicId = null;
        invoice.supplierName = null;
      }
    }

    if (input.supplierInvoiceReference !== undefined) {
      invoice.supplierInvoiceReference = input.supplierInvoiceReference?.trim() || null;
    }
    if (input.purchaseDate) invoice.purchaseDate = new Date(input.purchaseDate);
    if (input.dueDate) invoice.dueDate = new Date(input.dueDate);
    if (input.paymentType) invoice.paymentType = input.paymentType;
    if (input.description !== undefined) invoice.description = input.description?.trim() || null;

    if (input.lineItems) {
      const enriched = await Promise.all(
        input.lineItems.map(async (item) => {
          if (item.productPublicId) {
            const product = await ProductModel.findOne({ businessPublicId, publicId: item.productPublicId });
            if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${item.productPublicId} not found.`);
            return {
              productPublicId: product.publicId,
              productName: item.productName || product.name,
              sku: item.sku || product.sku,
              quantity: item.quantity,
              unit: item.unit || product.unit,
              unitPriceMinor: item.unitPriceMinor ?? product.purchasePriceMinor,
              lineDiscountMinor: item.lineDiscountMinor || 0
            };
          } else {
            return {
              productPublicId: null,
              productName: item.productName?.trim() || 'Item',
              sku: item.sku || null,
              quantity: item.quantity,
              unit: item.unit || 'PIECE',
              unitPriceMinor: item.unitPriceMinor,
              lineDiscountMinor: item.lineDiscountMinor || 0
            };
          }
        })
      );

      const calc = InvoiceCalculator.calculateTotals(enriched, input.discountMinor ?? invoice.discountMinor);
      invoice.lineItems = calc.lineItems as any;
      invoice.subtotalMinor = calc.subtotalMinor;
      invoice.discountMinor = calc.discountMinor;
      invoice.taxMinor = calc.taxMinor;
      invoice.totalMinor = calc.totalMinor;
      invoice.outstandingMinor = calc.totalMinor;
    } else if (input.discountMinor !== undefined) {
      const calc = InvoiceCalculator.calculateTotals(invoice.lineItems as any, input.discountMinor);
      invoice.discountMinor = calc.discountMinor;
      invoice.totalMinor = calc.totalMinor;
      invoice.outstandingMinor = calc.totalMinor;
    }

    await invoice.save();

    await AuditService.record({
      eventType: 'PURCHASES.INVOICE_UPDATED',
      actor: {
        userId,
        ipAddress: auditMetadata?.ipAddress,
        userAgent: auditMetadata?.userAgent
      },
      target: {
        businessId: businessPublicId,
        entityType: 'PurchaseInvoice',
        entityId: invoice.publicId
      },
      status: 'SUCCESS'
    });

    return invoice.toPublic();
  }

  /**
   * List Purchase Invoices with filters and pagination.
   */
  public static async listPurchaseInvoices(
    businessPublicId: string,
    params: {
      status?: InvoiceStatus;
      paymentStatus?: InvoicePaymentStatus;
      paymentType?: PurchasePaymentType;
      supplierPublicId?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 50));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { businessPublicId };
    if (params.status) filter.invoiceStatus = params.status;
    if (params.paymentStatus) filter.paymentStatus = params.paymentStatus;
    if (params.paymentType) filter.paymentType = params.paymentType;
    if (params.supplierPublicId) filter.supplierPublicId = params.supplierPublicId;

    if (params.search && params.search.trim()) {
      const regex = new RegExp(params.search.trim(), 'i');
      filter.$or = [
        { invoiceNumber: regex },
        { supplierName: regex },
        { supplierInvoiceReference: regex },
        { description: regex }
      ];
    }

    const [invoices, total] = await Promise.all([
      PurchaseInvoiceModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      PurchaseInvoiceModel.countDocuments(filter)
    ]);

    return {
      invoices: invoices.map((inv) => inv.toPublic()),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * Get single Purchase Invoice by publicId.
   */
  public static async getPurchaseInvoice(
    businessPublicId: string,
    invoicePublicId: string
  ): Promise<PurchaseInvoicePublic> {
    const invoice = await PurchaseInvoiceModel.findOne({ businessPublicId, publicId: invoicePublicId });
    if (!invoice) {
      throw new Error(`INVOICE_NOT_FOUND: Purchase invoice ${invoicePublicId} not found.`);
    }
    return invoice.toPublic();
  }

  /**
   * Purchases Summary Reporting.
   */
  public static async getPurchasesSummary(businessPublicId: string): Promise<PurchasesSummaryPublic> {
    const invoices = await PurchaseInvoiceModel.find({
      businessPublicId,
      invoiceStatus: InvoiceStatus.ISSUED
    });

    let totalPurchasesMinor = 0;
    let cashPurchasesMinor = 0;
    let creditPurchasesMinor = 0;
    let outstandingPayablesMinor = 0;
    let unpaidInvoicesCount = 0;
    let partiallyPaidInvoicesCount = 0;
    let paidInvoicesCount = 0;

    for (const inv of invoices) {
      totalPurchasesMinor += inv.totalMinor;
      if (inv.paymentType === PurchasePaymentType.CASH) {
        cashPurchasesMinor += inv.totalMinor;
      } else {
        creditPurchasesMinor += inv.totalMinor;
        outstandingPayablesMinor += inv.outstandingMinor;
      }

      if (inv.paymentStatus === InvoicePaymentStatus.UNPAID) unpaidInvoicesCount++;
      else if (inv.paymentStatus === InvoicePaymentStatus.PARTIALLY_PAID) partiallyPaidInvoicesCount++;
      else if (inv.paymentStatus === InvoicePaymentStatus.PAID) paidInvoicesCount++;
    }

    return {
      totalPurchasesMinor,
      cashPurchasesMinor,
      creditPurchasesMinor,
      outstandingPayablesMinor,
      totalInvoicesCount: invoices.length,
      unpaidInvoicesCount,
      partiallyPaidInvoicesCount,
      paidInvoicesCount,
      currency: CurrencyCode.BDT
    };
  }
}
