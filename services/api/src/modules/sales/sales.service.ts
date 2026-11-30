import { ClientSession } from 'mongoose';
import {
  CurrencyCode,
  InvoiceStatus,
  InvoicePaymentStatus,
  SalePaymentType,
  StockMovementType,
  StockMovementStatus,
  JournalSourceType,
  KhataTransactionType,
  CashTransactionType,
  CreateSalesInvoiceInput,
  UpdateSalesInvoiceInput,
  RecordCustomerInvoicePaymentInput,
  SalesInvoicePublic,
  SalesSummaryPublic
} from '@techytally/contracts';
import { SalesInvoiceModel, ISalesInvoiceDocument } from './sales-invoice.model';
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

export class SalesService {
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
   * Create Draft or Issued Sales Invoice.
   */
  public static async createSalesInvoice(
    businessPublicId: string,
    userId: string,
    input: CreateSalesInvoiceInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string },
    parentSession?: ClientSession
  ): Promise<SalesInvoicePublic> {
    const executeWork = async (session: ClientSession): Promise<SalesInvoicePublic> => {
      // 1. Idempotency Check
      if (idempotencyKey) {
        const existing = await SalesInvoiceModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Customer if Credit Sale or if provided
      let customerName: string | null = null;
      if (input.customerPublicId) {
        const contact = await ContactModel.findOne(
          { businessPublicId, publicId: input.customerPublicId },
          null,
          { session }
        );
        if (!contact) {
          throw new Error(`CUSTOMER_NOT_FOUND: Contact ${input.customerPublicId} does not exist in this business.`);
        }
        if (contact.status === 'archived') {
          throw new Error(`CUSTOMER_ARCHIVED: Contact ${contact.displayName} is archived.`);
        }
        customerName = contact.displayName;
      } else if (input.paymentType === SalePaymentType.CREDIT) {
        throw new Error('CUSTOMER_REQUIRED: Credit sales require a designated customer contact.');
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
              unitPriceMinor: item.unitPriceMinor ?? product.sellingPriceMinor,
              lineDiscountMinor: item.lineDiscountMinor || 0
            };
          } else {
            if (!item.productName || item.productName.trim().length === 0) {
              throw new Error('LINE_ITEM_NAME_REQUIRED: Non-catalog line items require a productName.');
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
        'SALES',
        new Date().getFullYear(),
        session
      );

      // 6. Instantiate Invoice
      const invoice = new SalesInvoiceModel({
        businessPublicId,
        invoiceNumber,
        customerPublicId: input.customerPublicId || null,
        customerName,
        invoiceDate: input.invoiceDate ? new Date(input.invoiceDate) : new Date(),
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
        await this.internalIssueSalesInvoice(invoice, userId, auditMetadata, session);
      }

      await AuditService.record({
        eventType: input.issueImmediately ? 'SALES.INVOICE_ISSUED' : 'SALES.INVOICE_CREATED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'SalesInvoice',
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
    };

    if (parentSession) {
      return executeWork(parentSession);
    }
    return databaseManager.withTransaction(executeWork);
  }

  /**
   * Internal helper to issue a sales invoice atomically:
   * - Validates state transition DRAFT -> ISSUED.
   * - Deducts stock for tracked physical products (with concurrency lock & negative stock check).
   * - Records stock movement records (SALE_ISSUE).
   * - Calculates exact COGS using current WAC.
   * - Posts authorative double-entry accounting journals:
   *     - Revenue: DR Cash(1000) or AR(1100) / CR Sales Revenue(4000)
   *     - COGS (if stock): DR COGS(5000) / CR Inventory(1200)
   * - Integrates into Khata or Cashbox without duplicate posting.
   */
  public static async internalIssueSalesInvoice(
    invoice: ISalesInvoiceDocument,
    userId: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string },
    session?: ClientSession
  ): Promise<ISalesInvoiceDocument> {
    if (invoice.invoiceStatus !== InvoiceStatus.DRAFT) {
      throw new Error(`INVALID_STATE: Invoice is in state '${invoice.invoiceStatus}', only DRAFT invoices can be issued.`);
    }

    const businessPublicId = invoice.businessPublicId;

    // Accounts lookup
    const cashAccount = await this.getAccountByCode(businessPublicId, '1000', session);
    const arAccount = await this.getAccountByCode(businessPublicId, '1100', session);
    const inventoryAccount = await this.getAccountByCode(businessPublicId, '1200', session);
    const salesRevenueAccount = await this.getAccountByCode(businessPublicId, '4000', session);
    const cogsAccount = await this.getAccountByCode(businessPublicId, '5000', session);

    // Resolve default location for stock deduction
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

    // Process Stock Deductions & COGS calculation
    let totalCogsMinor = 0;
    const movementReferences: string[] = [];

    for (const item of invoice.lineItems) {
      if (item.productPublicId) {
        const product = await ProductModel.findOne(
          { businessPublicId, publicId: item.productPublicId },
          null,
          { session }
        );

        if (product && product.trackInventory && product.productType === 'PHYSICAL') {
          // Concurrency lock: retrieve stock item
          const stockItem = await StockItemModel.findOne(
            { businessPublicId, productPublicId: product.publicId, locationPublicId: defaultLocation.publicId },
            null,
            { session }
          );

          if (!stockItem || stockItem.currentQuantity < item.quantity) {
            const available = stockItem?.currentQuantity ?? 0;
            throw new Error(
              `INSUFFICIENT_STOCK: Insufficient stock for product '${product.name}'. Required: ${item.quantity} ${product.unit}, Available: ${available} ${product.unit}.`
            );
          }

          // Exact WAC COGS deduction
          const lineCogsMinor =
            stockItem.currentQuantity === item.quantity
              ? stockItem.totalValueMinor
              : Math.floor((item.quantity * stockItem.totalValueMinor) / (stockItem.currentQuantity || 1));

          totalCogsMinor += lineCogsMinor;

          // Update stock item projection
          stockItem.currentQuantity -= item.quantity;
          stockItem.totalValueMinor -= lineCogsMinor;
          stockItem.averageCostMinor =
            stockItem.currentQuantity > 0
              ? Math.floor(stockItem.totalValueMinor / stockItem.currentQuantity)
              : 0;
          stockItem.totalQuantityOut += item.quantity;
          stockItem.lastMovementDate = new Date();
          await stockItem.save({ session });

          // Record authoritative StockMovement
          const movement = new StockMovementModel({
            businessPublicId,
            productPublicId: product.publicId,
            locationPublicId: defaultLocation.publicId,
            movementType: StockMovementType.SALE_ISSUE,
            quantityIn: 0,
            quantityOut: item.quantity,
            unit: product.unit,
            unitCostMinor: stockItem.averageCostMinor,
            totalCostMinor: lineCogsMinor,
            transactionDate: invoice.invoiceDate,
            sourceReference: `SALE-${invoice.invoiceNumber}`,
            status: StockMovementStatus.POSTED,
            reason: `Sales Invoice ${invoice.invoiceNumber}`,
            createdBy: userId,
            auditMetadata
          });
          await movement.save({ session });
          movementReferences.push(movement.publicId);
        }
      }
    }

    // Double-Entry Journal 1: Sales Revenue
    const revenueDebitAccountId =
      invoice.paymentType === SalePaymentType.CASH ? cashAccount.publicId : arAccount.publicId;

    const revenueJournal = await AccountingService.postJournal(
      {
        businessPublicId,
        transactionDate: invoice.invoiceDate,
        sourceType: JournalSourceType.SALE,
        sourceReference: `INV-${invoice.invoiceNumber}`,
        description: `Sales Invoice ${invoice.invoiceNumber} (${invoice.paymentType})`,
        lines: [
          {
            accountPublicId: revenueDebitAccountId,
            debitAmount: invoice.totalMinor,
            creditAmount: 0,
            contactPublicId: invoice.paymentType === SalePaymentType.CREDIT ? invoice.customerPublicId : null,
            description: `Receivable/Cash for invoice ${invoice.invoiceNumber}`
          },
          {
            accountPublicId: salesRevenueAccount.publicId,
            debitAmount: 0,
            creditAmount: invoice.totalMinor,
            description: `Sales revenue for invoice ${invoice.invoiceNumber}`
          }
        ],
        idempotencyKey: invoice.idempotencyKey ? `jrn_sale_${invoice.idempotencyKey}` : undefined,
        createdByUserPublicId: userId,
        auditMetadata
      },
      session
    );

    invoice.journalPublicId = revenueJournal.id;

    // Double-Entry Journal 2: COGS & Inventory Reduction (if physical goods sold)
    if (totalCogsMinor > 0) {
      const cogsJournal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: invoice.invoiceDate,
          sourceType: JournalSourceType.SALE,
          sourceReference: `COGS-${invoice.invoiceNumber}`,
          description: `COGS for Sales Invoice ${invoice.invoiceNumber}`,
          lines: [
            {
              accountPublicId: cogsAccount.publicId,
              debitAmount: totalCogsMinor,
              creditAmount: 0,
              description: `Cost of goods sold for ${invoice.invoiceNumber}`
            },
            {
              accountPublicId: inventoryAccount.publicId,
              debitAmount: 0,
              creditAmount: totalCogsMinor,
              description: `Inventory reduction for ${invoice.invoiceNumber}`
            }
          ],
          idempotencyKey: invoice.idempotencyKey ? `jrn_cogs_${invoice.idempotencyKey}` : undefined,
          createdByUserPublicId: userId,
          auditMetadata
        },
        session
      );
      invoice.cogsJournalPublicId = cogsJournal.id;
    }

    invoice.inventoryMovementReferences = movementReferences;

    // Khata or Cashbox Integration
    if (invoice.paymentType === SalePaymentType.CREDIT && invoice.customerPublicId) {
      // Record Khata Transaction for Customer
      const contact = await ContactModel.findOne(
        { businessPublicId, publicId: invoice.customerPublicId },
        null,
        { session }
      );

      if (contact) {
        const lastTx = await KhataTransactionModel.findOne({
          businessPublicId,
          contactPublicId: invoice.customerPublicId
        })
          .sort({ entryNumber: -1 })
          .session(session || null);

        const nextEntryNumber = lastTx ? lastTx.entryNumber + 1 : 1;

        const khataTx = new KhataTransactionModel({
          businessPublicId,
          contactPublicId: invoice.customerPublicId,
          journalPublicId: revenueJournal.id,
          entryNumber: nextEntryNumber,
          transactionDate: invoice.invoiceDate,
          transactionType: KhataTransactionType.CREDIT_SALE,
          description: `বিক্রয় চালান #${invoice.invoiceNumber}`,
          amountMinor: invoice.totalMinor,
          moneyReceivedMinor: 0,
          moneyPaidMinor: 0,
          sourceReference: `INV-${invoice.invoiceNumber}`,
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
    } else if (invoice.paymentType === SalePaymentType.CASH) {
      // Direct Cash Sale: creates Cashbox voucher atomically
      const cashVoucher = new CashVoucherModel({
        businessPublicId,
        sessionPublicId: null,
        journalEntryPublicId: revenueJournal.id,
        type: CashTransactionType.INCOME,
        amountPoisha: invoice.totalMinor,
        cashAccountPublicId: cashAccount.publicId,
        contraAccountPublicId: salesRevenueAccount.publicId,
        description: `বিক্রয় চালান #${invoice.invoiceNumber}`,
        receiptNumber: invoice.invoiceNumber,
        payeeOrPayerName: invoice.customerName || 'Cash Customer',
        transactionDate: invoice.invoiceDate,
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
   * Public endpoint method to issue a sales invoice.
   */
  public static async issueSalesInvoice(
    businessPublicId: string,
    invoicePublicId: string,
    userId: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<SalesInvoicePublic> {
    return databaseManager.withTransaction(async (session) => {
      const invoice = await SalesInvoiceModel.findOne(
        { businessPublicId, publicId: invoicePublicId },
        null,
        { session }
      );
      if (!invoice) {
        throw new Error(`INVOICE_NOT_FOUND: Sales invoice ${invoicePublicId} not found.`);
      }

      await this.internalIssueSalesInvoice(invoice, userId, auditMetadata, session);

      await AuditService.record({
        eventType: 'SALES.INVOICE_ISSUED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'SalesInvoice',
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
   * Record Customer Payment against an Issued Sales Invoice.
   */
  public static async recordPayment(
    businessPublicId: string,
    invoicePublicId: string,
    userId: string,
    input: RecordCustomerInvoicePaymentInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string },
    parentSession?: ClientSession
  ): Promise<SalesInvoicePublic> {
    const executeWork = async (session: ClientSession): Promise<SalesInvoicePublic> => {
      const invoice = await SalesInvoiceModel.findOne(
        { businessPublicId, publicId: invoicePublicId },
        null,
        { session }
      );
      if (!invoice) {
        throw new Error(`INVOICE_NOT_FOUND: Sales invoice ${invoicePublicId} not found.`);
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
      const targetDebitAccountCode = input.paymentMethod === 'BANK' ? '1010' : '1000';
      const debitAccount = await this.getAccountByCode(businessPublicId, targetDebitAccountCode, session);
      const arAccount = await this.getAccountByCode(businessPublicId, '1100', session);

      // Post Settlement Journal: DR Cash/Bank / CR AR
      const paymentJournal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
          sourceType: JournalSourceType.PAYMENT_RECEIVED,
          sourceReference: `PAY-${invoice.invoiceNumber}`,
          description: input.description?.trim() || `Customer payment on invoice ${invoice.invoiceNumber}`,
          lines: [
            {
              accountPublicId: debitAccount.publicId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              description: `Payment received for invoice ${invoice.invoiceNumber}`
            },
            {
              accountPublicId: arAccount.publicId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              contactPublicId: invoice.customerPublicId || null,
              description: `Receivable clearance for invoice ${invoice.invoiceNumber}`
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

      // If customer is associated, record Khata subledger entry and allocation
      if (invoice.customerPublicId) {
        const contact = await ContactModel.findOne(
          { businessPublicId, publicId: invoice.customerPublicId },
          null,
          { session }
        );

        if (contact) {
          const lastTx = await KhataTransactionModel.findOne({
            businessPublicId,
            contactPublicId: invoice.customerPublicId
          })
            .sort({ entryNumber: -1 })
            .session(session);

          const nextEntryNumber = lastTx ? lastTx.entryNumber + 1 : 1;

          const paymentTx = new KhataTransactionModel({
            businessPublicId,
            contactPublicId: invoice.customerPublicId,
            journalPublicId: paymentJournal.id,
            entryNumber: nextEntryNumber,
            transactionDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
            transactionType: KhataTransactionType.CUSTOMER_PAYMENT,
            description: input.description?.trim() || `কাস্টমার পেমেন্ট (চালান #${invoice.invoiceNumber})`,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: input.amountMinor,
            moneyPaidMinor: 0,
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
              contactPublicId: invoice.customerPublicId,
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
          type: CashTransactionType.KHATA_COLLECTION,
          amountPoisha: input.amountMinor,
          cashAccountPublicId: debitAccount.publicId,
          contraAccountPublicId: arAccount.publicId,
          description: input.description?.trim() || `Customer collection on invoice ${invoice.invoiceNumber}`,
          receiptNumber: input.receiptNumber || invoice.invoiceNumber,
          payeeOrPayerName: invoice.customerName || 'Customer',
          transactionDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
          createdByUserPublicId: userId,
          isReversed: false,
          idempotencyKey: idempotencyKey ? `csh_${idempotencyKey}` : null,
          auditMetadata
        });
        await cashVoucher.save({ session });
      }

      await AuditService.record({
        eventType: 'SALES.PAYMENT_RECORDED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'SalesInvoice',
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
    };

    if (parentSession) {
      return executeWork(parentSession);
    }
    return databaseManager.withTransaction(executeWork);
  }

  /**
   * Update DRAFT Sales Invoice.
   */
  public static async updateSalesInvoice(
    businessPublicId: string,
    invoicePublicId: string,
    userId: string,
    input: UpdateSalesInvoiceInput,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<SalesInvoicePublic> {
    const invoice = await SalesInvoiceModel.findOne({ businessPublicId, publicId: invoicePublicId });
    if (!invoice) {
      throw new Error(`INVOICE_NOT_FOUND: Sales invoice ${invoicePublicId} not found.`);
    }

    if (invoice.invoiceStatus !== InvoiceStatus.DRAFT) {
      throw new Error(`IMMUTABLE_INVOICE: Only DRAFT invoices can be updated. Status is '${invoice.invoiceStatus}'.`);
    }

    if (input.customerPublicId !== undefined) {
      if (input.customerPublicId) {
        const contact = await ContactModel.findOne({ businessPublicId, publicId: input.customerPublicId });
        if (!contact) throw new Error(`CUSTOMER_NOT_FOUND: Customer ${input.customerPublicId} does not exist.`);
        invoice.customerPublicId = contact.publicId;
        invoice.customerName = contact.displayName;
      } else {
        if (invoice.paymentType === SalePaymentType.CREDIT) {
          throw new Error('CUSTOMER_REQUIRED: Credit sales require a customer contact.');
        }
        invoice.customerPublicId = null;
        invoice.customerName = null;
      }
    }

    if (input.invoiceDate) invoice.invoiceDate = new Date(input.invoiceDate);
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
              unitPriceMinor: item.unitPriceMinor ?? product.sellingPriceMinor,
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
      eventType: 'SALES.INVOICE_UPDATED',
      actor: {
        userId,
        ipAddress: auditMetadata?.ipAddress,
        userAgent: auditMetadata?.userAgent
      },
      target: {
        businessId: businessPublicId,
        entityType: 'SalesInvoice',
        entityId: invoice.publicId
      },
      status: 'SUCCESS'
    });

    return invoice.toPublic();
  }

  /**
   * List Sales Invoices with filters and pagination.
   */
  public static async listSalesInvoices(
    businessPublicId: string,
    params: {
      status?: InvoiceStatus;
      paymentStatus?: InvoicePaymentStatus;
      paymentType?: SalePaymentType;
      customerPublicId?: string;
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
    if (params.customerPublicId) filter.customerPublicId = params.customerPublicId;

    if (params.search && params.search.trim()) {
      const regex = new RegExp(params.search.trim(), 'i');
      filter.$or = [{ invoiceNumber: regex }, { customerName: regex }, { description: regex }];
    }

    const [invoices, total] = await Promise.all([
      SalesInvoiceModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      SalesInvoiceModel.countDocuments(filter)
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
   * Get single Sales Invoice by publicId.
   */
  public static async getSalesInvoice(
    businessPublicId: string,
    invoicePublicId: string
  ): Promise<SalesInvoicePublic> {
    const invoice = await SalesInvoiceModel.findOne({ businessPublicId, publicId: invoicePublicId });
    if (!invoice) {
      throw new Error(`INVOICE_NOT_FOUND: Sales invoice ${invoicePublicId} not found.`);
    }
    return invoice.toPublic();
  }

  /**
   * Sales Summary Reporting.
   */
  public static async getSalesSummary(businessPublicId: string): Promise<SalesSummaryPublic> {
    const invoices = await SalesInvoiceModel.find({
      businessPublicId,
      invoiceStatus: InvoiceStatus.ISSUED
    });

    let totalSalesMinor = 0;
    let cashSalesMinor = 0;
    let creditSalesMinor = 0;
    let outstandingReceivablesMinor = 0;
    let unpaidInvoicesCount = 0;
    let partiallyPaidInvoicesCount = 0;
    let paidInvoicesCount = 0;

    for (const inv of invoices) {
      totalSalesMinor += inv.totalMinor;
      if (inv.paymentType === SalePaymentType.CASH) {
        cashSalesMinor += inv.totalMinor;
      } else {
        creditSalesMinor += inv.totalMinor;
        outstandingReceivablesMinor += inv.outstandingMinor;
      }

      if (inv.paymentStatus === InvoicePaymentStatus.UNPAID) unpaidInvoicesCount++;
      else if (inv.paymentStatus === InvoicePaymentStatus.PARTIALLY_PAID) partiallyPaidInvoicesCount++;
      else if (inv.paymentStatus === InvoicePaymentStatus.PAID) paidInvoicesCount++;
    }

    // Aggregate COGS from movements
    const movements = await StockMovementModel.find({
      businessPublicId,
      movementType: StockMovementType.SALE_ISSUE,
      status: StockMovementStatus.POSTED
    });

    const totalCogsMinor = movements.reduce((acc, m) => acc + (m.totalCostMinor || 0), 0);

    return {
      totalSalesMinor,
      cashSalesMinor,
      creditSalesMinor,
      outstandingReceivablesMinor,
      totalInvoicesCount: invoices.length,
      unpaidInvoicesCount,
      partiallyPaidInvoicesCount,
      paidInvoicesCount,
      totalCogsMinor,
      currency: CurrencyCode.BDT
    };
  }
}
