import { ClientSession } from 'mongoose';
import {
  CurrencyCode,
  JournalSourceType,
  KhataTransactionType,
  MinorUnitAmount,
  ContactType,
  ContactStatus,
  KhataStatementEntryPublic,
  ContactStatementPublic,
  ContactBalanceSummaryPublic,
  KhataDashboardSummaryPublic
} from '@techytally/contracts';
import { ContactModel, IContactDocument } from '../contacts/contact.model';
import { AccountModel, IAccountDocument } from '../accounting/account.model';
import { KhataTransactionModel } from './khata-transaction.model';
import { PaymentAllocationModel } from './payment-allocation.model';
import { AccountingService } from '../accounting/accounting.service';
import { withTransaction } from '../../database';
import { Money, MoneyError } from '../../shared/money';
import {
  CreditSaleInput,
  CustomerCollectionInput,
  CreditPurchaseInput,
  SupplierPaymentInput,
  OpeningBalanceInput,
  ReverseKhataInput
} from './khata.validation';

export class KhataService {
  /**
   * Helper to fetch and validate tenant contact.
   */
  private static async getValidContact(
    businessPublicId: string,
    contactPublicId: string,
    session?: ClientSession
  ): Promise<IContactDocument> {
    const contact = await ContactModel.findOne(
      { businessPublicId, publicId: contactPublicId },
      null,
      { session }
    );
    if (!contact) {
      throw new Error(`CONTACT_NOT_FOUND: Contact ${contactPublicId} not found in this business.`);
    }
    if (contact.status === 'archived') {
      throw new Error(`CONTACT_ARCHIVED: Contact ${contact.displayName} is archived.`);
    }
    return contact;
  }

  /**
   * Helper to retrieve required accounts by account code.
   */
  private static async getAccountByCode(
    businessPublicId: string,
    accountCode: string,
    session?: ClientSession
  ): Promise<IAccountDocument> {
    const account = await AccountModel.findOne(
      { businessPublicId, accountCode },
      null,
      { session }
    );
    if (!account) {
      throw new Error(
        `ACCOUNT_NOT_FOUND: Required account code ${accountCode} was not found. Please ensure chart of accounts is provisioned.`
      );
    }
    return account;
  }

  /**
   * A. Customer Credit Sale — বাকিতে বিক্রি
   * Debit: Accounts Receivable (1100)
   * Credit: Sales Revenue (4000)
   */
  public static async recordCreditSale(
    businessPublicId: string,
    input: CreditSaleInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<KhataStatementEntryPublic> {
    Money.assertValidMinorUnit(input.amountMinor, 'Credit sale amount');

    return withTransaction(async (session) => {
      // 1. Idempotency Check
      if (input.idempotencyKey) {
        const existing = await KhataTransactionModel.findOne(
          { businessPublicId, idempotencyKey: input.idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Contact
      const contact = await KhataService.getValidContact(businessPublicId, input.contactId, session);
      if (contact.contactType === ContactType.SUPPLIER) {
        throw new Error('INVALID_CONTACT_TYPE: Cannot record a customer credit sale against a supplier-only contact.');
      }

      // Check current contact balance
      const contactBal = await KhataService.getContactBalance(businessPublicId, contact.publicId, session);

      // 3. Resolve Accounts
      const arAccount = await KhataService.getAccountByCode(businessPublicId, '1100', session);
      const salesAccount = await KhataService.getAccountByCode(businessPublicId, '4000', session);

      const sourceRef = input.sourceReference || `CS-${Date.now()}`;

      // 4. Post Accounting Journal
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.transactionDate || new Date(),
          sourceType: JournalSourceType.SALE,
          sourceReference: sourceRef,
          description: input.description || 'Credit sale',
          currency: CurrencyCode.BDT,
          createdByUserPublicId: userPublicId,
          auditMetadata: meta,
          lines: [
            {
              accountPublicId: arAccount.publicId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              contactPublicId: contact.publicId,
              description: input.description
            },
            {
              accountPublicId: salesAccount.publicId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              description: input.description
            }
          ]
        },
        session
      );

      // 5. Create Khata Transaction record
      const createdTxs = await KhataTransactionModel.create(
        [
          {
            businessPublicId,
            contactPublicId: contact.publicId,
            journalPublicId: journal.id,
            entryNumber: journal.entryNumber,
            transactionDate: new Date(journal.transactionDate),
            transactionType: KhataTransactionType.CREDIT_SALE,
            description: input.description,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: 0,
            moneyPaidMinor: 0,
            sourceReference: sourceRef,
            idempotencyKey: input.idempotencyKey || null,
            status: 'POSTED',
            createdByUserPublicId: userPublicId,
            auditMetadata: meta
          }
        ],
        { session }
      );
      const khataTx = createdTxs[0];
      if (!khataTx) {
        throw new Error('FAILED_TO_CREATE_KHATA_TRANSACTION');
      }

      const newReceivableBal = Money.add(contactBal.receivableDue, input.amountMinor);
      return khataTx.toPublic(newReceivableBal);
    });
  }

  /**
   * B. Customer Payment Received / Collection — টাকা পেলাম
   * Debit: Cash on Hand (1000) or Bank (1010)
   * Credit: Accounts Receivable (1100)
   */
  public static async recordCustomerCollection(
    businessPublicId: string,
    input: CustomerCollectionInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<KhataStatementEntryPublic> {
    Money.assertValidMinorUnit(input.amountMinor, 'Collection amount');

    return withTransaction(async (session) => {
      // 1. Idempotency Check
      if (input.idempotencyKey) {
        const existing = await KhataTransactionModel.findOne(
          { businessPublicId, idempotencyKey: input.idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Contact
      const contact = await KhataService.getValidContact(businessPublicId, input.contactId, session);

      // 3. Check outstanding receivable balance to prevent unallocated overpayment
      const contactBal = await KhataService.getContactBalance(businessPublicId, contact.publicId, session);
      if (input.amountMinor > contactBal.receivableDue) {
        throw new MoneyError(
          `OVERPAYMENT_REJECTED: Collection amount (৳${Money.formatMinorToDecimal(
            input.amountMinor
          )}) exceeds outstanding customer due (৳${Money.formatMinorToDecimal(contactBal.receivableDue)}).`,
          'OVERPAYMENT_NOT_PERMITTED'
        );
      }

      // 4. Resolve Accounts
      const assetCode = input.paymentMethod === 'BANK' ? '1010' : '1000';
      const cashOrBank = await KhataService.getAccountByCode(businessPublicId, assetCode, session);
      const arAccount = await KhataService.getAccountByCode(businessPublicId, '1100', session);

      const sourceRef = input.sourceReference || `RCPT-${Date.now()}`;

      // 5. Post Accounting Journal
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.transactionDate || new Date(),
          sourceType: JournalSourceType.PAYMENT_RECEIVED,
          sourceReference: sourceRef,
          description: input.description || 'Customer collection',
          currency: CurrencyCode.BDT,
          createdByUserPublicId: userPublicId,
          auditMetadata: meta,
          lines: [
            {
              accountPublicId: cashOrBank.publicId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              description: input.description
            },
            {
              accountPublicId: arAccount.publicId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              contactPublicId: contact.publicId,
              description: input.description
            }
          ]
        },
        session
      );

      // 6. Create Khata Transaction record
      const createdTxs = await KhataTransactionModel.create(
        [
          {
            businessPublicId,
            contactPublicId: contact.publicId,
            journalPublicId: journal.id,
            entryNumber: journal.entryNumber,
            transactionDate: new Date(journal.transactionDate),
            transactionType: KhataTransactionType.CUSTOMER_PAYMENT,
            description: input.description,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: input.amountMinor,
            moneyPaidMinor: 0,
            sourceReference: sourceRef,
            idempotencyKey: input.idempotencyKey || null,
            status: 'POSTED',
            createdByUserPublicId: userPublicId,
            auditMetadata: meta
          }
        ],
        { session }
      );
      const khataTx = createdTxs[0];
      if (!khataTx) {
        throw new Error('FAILED_TO_CREATE_KHATA_TRANSACTION');
      }

      // 7. Auto-allocate payment across outstanding credit sales (FIFO order)
      let unallocated = input.amountMinor;
      const creditSales = await KhataTransactionModel.find(
        {
          businessPublicId,
          contactPublicId: contact.publicId,
          transactionType: {
            $in: [KhataTransactionType.CREDIT_SALE, KhataTransactionType.CUSTOMER_OPENING_BALANCE]
          },
          status: 'POSTED'
        },
        null,
        { sort: { transactionDate: 1, entryNumber: 1 }, session }
      );

      for (const cs of creditSales) {
        if (unallocated <= 0) break;

        // Sum previous allocations for this credit sale
        const existingAllocations = await PaymentAllocationModel.find(
          { creditTransactionPublicId: cs.publicId },
          null,
          { session }
        );
        const previouslyAllocated = existingAllocations.reduce((sum, a) => sum + a.allocatedAmountMinor, 0);
        const remainingOnSale = cs.amountMinor - previouslyAllocated;

        if (remainingOnSale > 0) {
          const allocAmount = Math.min(unallocated, remainingOnSale);
          await PaymentAllocationModel.create(
            [
              {
                businessPublicId,
                contactPublicId: contact.publicId,
                paymentTransactionPublicId: khataTx.publicId,
                creditTransactionPublicId: cs.publicId,
                allocatedAmountMinor: allocAmount
              }
            ],
            { session }
          );
          unallocated -= allocAmount;
        }
      }

      const newReceivableBal = Money.subtract(contactBal.receivableDue, input.amountMinor);
      return khataTx.toPublic(newReceivableBal);
    });
  }

  /**
   * C. Supplier Credit Purchase / Expense — বাকিতে কিনলাম
   * Debit: Operating Expenses (6000)
   * Credit: Accounts Payable (2000)
   */
  public static async recordCreditPurchase(
    businessPublicId: string,
    input: CreditPurchaseInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<KhataStatementEntryPublic> {
    Money.assertValidMinorUnit(input.amountMinor, 'Credit purchase amount');

    return withTransaction(async (session) => {
      // 1. Idempotency Check
      if (input.idempotencyKey) {
        const existing = await KhataTransactionModel.findOne(
          { businessPublicId, idempotencyKey: input.idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Contact
      const contact = await KhataService.getValidContact(businessPublicId, input.contactId, session);
      if (contact.contactType === ContactType.CUSTOMER) {
        throw new Error('INVALID_CONTACT_TYPE: Cannot record a supplier purchase against a customer-only contact.');
      }

      // Check current contact balance
      const contactBal = await KhataService.getContactBalance(businessPublicId, contact.publicId, session);

      // 3. Resolve Accounts
      const expAccount = await KhataService.getAccountByCode(businessPublicId, '6000', session);
      const apAccount = await KhataService.getAccountByCode(businessPublicId, '2000', session);

      const sourceRef = input.sourceReference || `CP-${Date.now()}`;

      // 4. Post Accounting Journal
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.transactionDate || new Date(),
          sourceType: JournalSourceType.PURCHASE,
          sourceReference: sourceRef,
          description: input.description || 'Credit purchase',
          currency: CurrencyCode.BDT,
          createdByUserPublicId: userPublicId,
          auditMetadata: meta,
          lines: [
            {
              accountPublicId: expAccount.publicId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              description: input.description
            },
            {
              accountPublicId: apAccount.publicId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              contactPublicId: contact.publicId,
              description: input.description
            }
          ]
        },
        session
      );

      // 5. Create Khata Transaction record
      const createdTxs = await KhataTransactionModel.create(
        [
          {
            businessPublicId,
            contactPublicId: contact.publicId,
            journalPublicId: journal.id,
            entryNumber: journal.entryNumber,
            transactionDate: new Date(journal.transactionDate),
            transactionType: KhataTransactionType.CREDIT_PURCHASE,
            description: input.description,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: 0,
            moneyPaidMinor: 0,
            sourceReference: sourceRef,
            idempotencyKey: input.idempotencyKey || null,
            status: 'POSTED',
            createdByUserPublicId: userPublicId,
            auditMetadata: meta
          }
        ],
        { session }
      );
      const khataTx = createdTxs[0];
      if (!khataTx) {
        throw new Error('FAILED_TO_CREATE_KHATA_TRANSACTION');
      }

      const newPayableBal = Money.add(contactBal.payableDue, input.amountMinor);
      return khataTx.toPublic(newPayableBal);
    });
  }

  /**
   * D. Supplier Payment — টাকা দিলাম
   * Debit: Accounts Payable (2000)
   * Credit: Cash on Hand (1000) or Bank (1010)
   */
  public static async recordSupplierPayment(
    businessPublicId: string,
    input: SupplierPaymentInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<KhataStatementEntryPublic> {
    Money.assertValidMinorUnit(input.amountMinor, 'Supplier payment amount');

    return withTransaction(async (session) => {
      // 1. Idempotency Check
      if (input.idempotencyKey) {
        const existing = await KhataTransactionModel.findOne(
          { businessPublicId, idempotencyKey: input.idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Contact
      const contact = await KhataService.getValidContact(businessPublicId, input.contactId, session);

      // 3. Check outstanding payable to prevent unallocated supplier overpayment
      const contactBal = await KhataService.getContactBalance(businessPublicId, contact.publicId, session);
      if (input.amountMinor > contactBal.payableDue) {
        throw new MoneyError(
          `OVERPAYMENT_REJECTED: Payment amount (৳${Money.formatMinorToDecimal(
            input.amountMinor
          )}) exceeds outstanding supplier payable (৳${Money.formatMinorToDecimal(contactBal.payableDue)}).`,
          'OVERPAYMENT_NOT_PERMITTED'
        );
      }

      // 4. Resolve Accounts
      const assetCode = input.paymentMethod === 'BANK' ? '1010' : '1000';
      const cashOrBank = await KhataService.getAccountByCode(businessPublicId, assetCode, session);
      const apAccount = await KhataService.getAccountByCode(businessPublicId, '2000', session);

      const sourceRef = input.sourceReference || `SP-${Date.now()}`;

      // 5. Post Accounting Journal
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.transactionDate || new Date(),
          sourceType: JournalSourceType.PAYMENT_MADE,
          sourceReference: sourceRef,
          description: input.description || 'Supplier payment',
          currency: CurrencyCode.BDT,
          createdByUserPublicId: userPublicId,
          auditMetadata: meta,
          lines: [
            {
              accountPublicId: apAccount.publicId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              contactPublicId: contact.publicId,
              description: input.description
            },
            {
              accountPublicId: cashOrBank.publicId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              description: input.description
            }
          ]
        },
        session
      );

      // 6. Create Khata Transaction record
      const createdTxs = await KhataTransactionModel.create(
        [
          {
            businessPublicId,
            contactPublicId: contact.publicId,
            journalPublicId: journal.id,
            entryNumber: journal.entryNumber,
            transactionDate: new Date(journal.transactionDate),
            transactionType: KhataTransactionType.SUPPLIER_PAYMENT,
            description: input.description,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: 0,
            moneyPaidMinor: input.amountMinor,
            sourceReference: sourceRef,
            idempotencyKey: input.idempotencyKey || null,
            status: 'POSTED',
            createdByUserPublicId: userPublicId,
            auditMetadata: meta
          }
        ],
        { session }
      );
      const khataTx = createdTxs[0];
      if (!khataTx) {
        throw new Error('FAILED_TO_CREATE_KHATA_TRANSACTION');
      }

      // 7. Perform FIFO Payment Allocation against outstanding credit purchases
      const creditPurchases = await KhataTransactionModel.find(
        {
          businessPublicId,
          contactPublicId: contact.publicId,
          transactionType: {
            $in: [KhataTransactionType.CREDIT_PURCHASE, KhataTransactionType.SUPPLIER_OPENING_BALANCE]
          },
          status: 'POSTED'
        },
        null,
        { session }
      ).sort({ transactionDate: 1, entryNumber: 1 });

      let unallocated = input.amountMinor;

      for (const cp of creditPurchases) {
        if (unallocated <= 0) break;

        const existingAllocations = await PaymentAllocationModel.find(
          {
            businessPublicId,
            creditTransactionPublicId: cp.publicId
          },
          null,
          { session }
        );
        const previouslyAllocated = existingAllocations.reduce((sum, a) => sum + a.allocatedAmountMinor, 0);
        const remainingOnPurchase = cp.amountMinor - previouslyAllocated;

        if (remainingOnPurchase > 0) {
          const allocAmount = Math.min(unallocated, remainingOnPurchase);
          await PaymentAllocationModel.create(
            [
              {
                businessPublicId,
                contactPublicId: contact.publicId,
                paymentTransactionPublicId: khataTx.publicId,
                creditTransactionPublicId: cp.publicId,
                allocatedAmountMinor: allocAmount
              }
            ],
            { session }
          );
          unallocated -= allocAmount;
        }
      }

      const newPayableBal = Money.subtract(contactBal.payableDue, input.amountMinor);
      return khataTx.toPublic(newPayableBal);
    });
  }

  /**
   * E & F. Contact Opening Balance
   * - If RECEIVABLE (Customer owes): Debit AR (1100), Credit Opening Balance Equity (3900)
   * - If PAYABLE (Business owes): Debit Opening Balance Equity (3900), Credit AP (2000)
   */
  public static async recordOpeningBalance(
    businessPublicId: string,
    input: OpeningBalanceInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<KhataStatementEntryPublic> {
    Money.assertValidMinorUnit(input.amountMinor, 'Opening balance amount');

    return withTransaction(async (session) => {
      // 1. Idempotency Check
      if (input.idempotencyKey) {
        const existing = await KhataTransactionModel.findOne(
          { businessPublicId, idempotencyKey: input.idempotencyKey },
          null,
          { session }
        );
        if (existing) {
          return existing.toPublic();
        }
      }

      // 2. Validate Contact
      const contact = await KhataService.getValidContact(businessPublicId, input.contactId, session);

      // 3. Resolve Accounts
      const obeAccount = await KhataService.getAccountByCode(businessPublicId, '3900', session);

      let txType: KhataTransactionType;
      let debitAccountId: string;
      let creditAccountId: string;
      let desc = input.description?.trim();

      if (input.balanceType === 'RECEIVABLE') {
        const arAccount = await KhataService.getAccountByCode(businessPublicId, '1100', session);
        txType = KhataTransactionType.CUSTOMER_OPENING_BALANCE;
        debitAccountId = arAccount.publicId;
        creditAccountId = obeAccount.publicId;
        desc = desc || `Customer Opening Balance for ${contact.displayName}`;
      } else {
        const apAccount = await KhataService.getAccountByCode(businessPublicId, '2000', session);
        txType = KhataTransactionType.SUPPLIER_OPENING_BALANCE;
        debitAccountId = obeAccount.publicId;
        creditAccountId = apAccount.publicId;
        desc = desc || `Supplier Opening Balance for ${contact.displayName}`;
      }

      const sourceRef = `OB-${contact.publicId}-${input.balanceType}`;

      // 4. Post Accounting Journal
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.transactionDate || new Date(),
          sourceType: JournalSourceType.OPENING_BALANCE,
          sourceReference: sourceRef,
          description: desc,
          currency: CurrencyCode.BDT,
          createdByUserPublicId: userPublicId,
          auditMetadata: meta,
          lines: [
            {
              accountPublicId: debitAccountId,
              debitAmount: input.amountMinor,
              creditAmount: 0,
              contactPublicId: input.balanceType === 'RECEIVABLE' ? contact.publicId : undefined,
              description: desc
            },
            {
              accountPublicId: creditAccountId,
              debitAmount: 0,
              creditAmount: input.amountMinor,
              contactPublicId: input.balanceType === 'PAYABLE' ? contact.publicId : undefined,
              description: desc
            }
          ]
        },
        session
      );

      // 5. Create Khata Transaction record
      const createdTxs = await KhataTransactionModel.create(
        [
          {
            businessPublicId,
            contactPublicId: contact.publicId,
            journalPublicId: journal.id,
            entryNumber: journal.entryNumber,
            transactionDate: new Date(journal.transactionDate),
            transactionType: txType,
            description: desc,
            amountMinor: input.amountMinor,
            moneyReceivedMinor: 0,
            moneyPaidMinor: 0,
            sourceReference: sourceRef,
            idempotencyKey: input.idempotencyKey || null,
            status: 'POSTED',
            createdByUserPublicId: userPublicId,
            auditMetadata: meta
          }
        ],
        { session }
      );
      const khataTx = createdTxs[0];
      if (!khataTx) {
        throw new Error('FAILED_TO_CREATE_KHATA_TRANSACTION');
      }

      return khataTx.toPublic(input.amountMinor);
    });
  }

  /**
   * Safe Khata Transaction Reversal
   * Reverses original transaction via accounting engine, marks transaction REVERSED,
   * unbinds allocations, and preserves complete audit history.
   */
  public static async reverseKhataTransaction(
    businessPublicId: string,
    input: ReverseKhataInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<KhataStatementEntryPublic> {
    return withTransaction(async (session) => {
      const originalTx = await KhataTransactionModel.findOne(
        { businessPublicId, publicId: input.transactionId },
        null,
        { session }
      );

      if (!originalTx) {
        throw new Error(`TRANSACTION_NOT_FOUND: Khata transaction ${input.transactionId} not found.`);
      }

      if (originalTx.status === 'REVERSED') {
        throw new Error(`ALREADY_REVERSED: Transaction ${originalTx.publicId} has already been reversed.`);
      }

      // 1. Reverse underlying accounting journal
      const reversalJournal = await AccountingService.reverseJournal(
        {
          businessPublicId,
          originalJournalPublicId: originalTx.journalPublicId,
          reversalReason: input.reversalReason || 'Transaction reversal',
          createdByUserPublicId: userPublicId,
          idempotencyKey: input.idempotencyKey,
          auditMetadata: meta
        },
        session
      );

      // 2. Create compensating reversal Khata transaction
      const createdReversals = await KhataTransactionModel.create(
        [
          {
            businessPublicId,
            contactPublicId: originalTx.contactPublicId,
            journalPublicId: reversalJournal.id,
            entryNumber: reversalJournal.entryNumber,
            transactionDate: new Date(),
            transactionType: KhataTransactionType.REVERSAL,
            description: `Reversal of #${originalTx.entryNumber}: ${(input.reversalReason || 'Transaction reversal').trim()}`,
            amountMinor: originalTx.amountMinor,
            moneyReceivedMinor: 0,
            moneyPaidMinor: 0,
            sourceReference: `REV-${originalTx.publicId}`,
            status: 'POSTED',
            reversalOfTransactionPublicId: originalTx.publicId,
            createdByUserPublicId: userPublicId,
            auditMetadata: meta
          }
        ],
        { session }
      );
      const reversalTx = createdReversals[0];
      if (!reversalTx) {
        throw new Error('FAILED_TO_CREATE_REVERSAL_TRANSACTION');
      }

      // 3. Mark original transaction reversed
      originalTx.status = 'REVERSED';
      originalTx.reversedByTransactionPublicId = reversalTx.publicId;
      await originalTx.save({ session });

      // 4. Remove any payment allocations tied to this transaction
      await PaymentAllocationModel.deleteMany(
        {
          businessPublicId,
          $or: [
            { paymentTransactionPublicId: originalTx.publicId },
            { creditTransactionPublicId: originalTx.publicId }
          ]
        },
        { session }
      );

      const restoredBal = await KhataService.getContactBalance(businessPublicId, originalTx.contactPublicId, session);
      return reversalTx.toPublic(restoredBal.receivableDue || restoredBal.payableDue);
    });
  }

  /**
   * Calculates isolated, authoritative receivable and payable balances for a contact.
   */
  public static async getContactBalance(
    businessPublicId: string,
    contactPublicId: string,
    session?: ClientSession
  ): Promise<ContactBalanceSummaryPublic> {
    const contact = await ContactModel.findOne(
      { businessPublicId, publicId: contactPublicId },
      null,
      { session }
    );
    if (!contact) {
      throw new Error(`CONTACT_NOT_FOUND: Contact ${contactPublicId} not found.`);
    }

    // Query all journal lines attributed to this contact
    const pipeline = [
      {
        $match: {
          businessPublicId,
          'lines.contactPublicId': contact.publicId
        }
      },
      { $unwind: '$lines' },
      { $match: { 'lines.contactPublicId': contact.publicId } },
      {
        $group: {
          _id: '$lines.accountCode',
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' },
          count: { $sum: 1 },
          lastDate: { $max: '$transactionDate' }
        }
      }
    ];

    const results = await AccountModel.db.collection('journal_entries').aggregate(pipeline).toArray();

    let receivableDue: MinorUnitAmount = 0; // Customer AR (1100): Debits - Credits
    let payableDue: MinorUnitAmount = 0; // Supplier AP (2000): Credits - Debits
    let totalTxCount = 0;
    let lastTxDate: Date | null = null;

    for (const r of results) {
      totalTxCount += r.count || 0;
      if (r.lastDate && (!lastTxDate || r.lastDate > lastTxDate)) {
        lastTxDate = r.lastDate;
      }

      if (r._id === '1100') {
        // Accounts Receivable
        receivableDue = Money.subtract(r.totalDebit || 0, r.totalCredit || 0);
      } else if (r._id === '2000') {
        // Accounts Payable
        payableDue = Money.subtract(r.totalCredit || 0, r.totalDebit || 0);
      }
    }

    return {
      contactId: contact.publicId,
      displayName: contact.displayName,
      contactType: contact.contactType,
      phone: contact.phone || null,
      currency: CurrencyCode.BDT,
      receivableDue: Math.max(0, receivableDue),
      payableDue: Math.max(0, payableDue),
      netDue: Money.subtract(receivableDue, payableDue),
      transactionCount: totalTxCount,
      lastTransactionDate: lastTxDate ? lastTxDate.toISOString() : null
    };
  }

  /**
   * Generates a chronologically sorted, running-balance statement for a contact.
   */
  public static async getContactStatement(
    businessPublicId: string,
    contactPublicId: string,
    options?: { fromDate?: string; toDate?: string }
  ): Promise<ContactStatementPublic> {
    const contact = await ContactModel.findOne({ businessPublicId, publicId: contactPublicId });
    if (!contact) {
      throw new Error(`CONTACT_NOT_FOUND: Contact ${contactPublicId} not found.`);
    }

    // Fetch all Khata transactions chronologically
    const allTransactions = await KhataTransactionModel.find({
      businessPublicId,
      contactPublicId: contact.publicId
    }).sort({ transactionDate: 1, entryNumber: 1 });

    const entries: KhataStatementEntryPublic[] = [];
    let runningBalance: MinorUnitAmount = 0;
    let periodOpeningBalance: MinorUnitAmount = 0;
    let totalDebit: MinorUnitAmount = 0;
    let totalCredit: MinorUnitAmount = 0;

    const fromTime = options?.fromDate ? new Date(options.fromDate).getTime() : null;
    const toTime = options?.toDate ? new Date(options.toDate).getTime() : null;

    for (const tx of allTransactions) {
      const txTime = tx.transactionDate.getTime();

      // Determine balance impact based on transaction type
      let delta = 0;
      if (contact.contactType === ContactType.SUPPLIER) {
        // Supplier accounting: Credits increase payable, Debits decrease payable
        if (
          tx.transactionType === KhataTransactionType.CREDIT_PURCHASE ||
          tx.transactionType === KhataTransactionType.SUPPLIER_OPENING_BALANCE
        ) {
          delta = tx.amountMinor;
        } else if (tx.transactionType === KhataTransactionType.SUPPLIER_PAYMENT) {
          delta = -tx.amountMinor;
        } else if (tx.transactionType === KhataTransactionType.REVERSAL) {
          const orig = allTransactions.find((t) => t.publicId === tx.reversalOfTransactionPublicId);
          delta = orig?.transactionType === KhataTransactionType.SUPPLIER_PAYMENT ? tx.amountMinor : -tx.amountMinor;
        }
      } else {
        // Customer accounting: Debits increase receivable, Credits decrease receivable
        if (
          tx.transactionType === KhataTransactionType.CREDIT_SALE ||
          tx.transactionType === KhataTransactionType.CUSTOMER_OPENING_BALANCE
        ) {
          delta = tx.amountMinor;
        } else if (tx.transactionType === KhataTransactionType.CUSTOMER_PAYMENT) {
          delta = -tx.amountMinor;
        } else if (tx.transactionType === KhataTransactionType.REVERSAL) {
          const orig = allTransactions.find((t) => t.publicId === tx.reversalOfTransactionPublicId);
          delta = orig?.transactionType === KhataTransactionType.CUSTOMER_PAYMENT ? tx.amountMinor : -tx.amountMinor;
        }
      }

      if (fromTime && txTime < fromTime) {
        if (delta >= 0) {
          periodOpeningBalance = Money.add(periodOpeningBalance, delta);
        } else {
          periodOpeningBalance = Money.subtract(periodOpeningBalance, Math.abs(delta));
        }
        runningBalance = periodOpeningBalance;
        continue;
      }

      if (toTime && txTime > toTime) {
        continue;
      }

      if (delta >= 0) {
        runningBalance = Money.add(runningBalance, delta);
        totalDebit = Money.add(totalDebit, delta);
      } else {
        runningBalance = Money.subtract(runningBalance, Math.abs(delta));
        totalCredit = Money.add(totalCredit, Math.abs(delta));
      }

      entries.push(tx.toPublic(runningBalance));
    }

    return {
      contact: contact.toPublic(),
      asOfDate: new Date().toISOString().split('T')[0] || '',
      currency: CurrencyCode.BDT,
      openingBalance: periodOpeningBalance,
      closingBalance: runningBalance,
      totalDebit,
      totalCredit,
      entries
    };
  }

  /**
   * Generates business-wide Khata Dashboard summary from authoritative journal data.
   */
  public static async getKhataSummary(
    businessPublicId: string
  ): Promise<KhataDashboardSummaryPublic> {
    // 1. Authoritative Total Receivables (AR 1100) & Total Payables (AP 2000)
    const arAccount = await AccountModel.findOne({ businessPublicId, accountCode: '1100' });
    const apAccount = await AccountModel.findOne({ businessPublicId, accountCode: '2000' });

    let totalReceivables = 0;
    let totalPayables = 0;

    if (arAccount) {
      const arBal = await AccountingService.getAccountBalance(businessPublicId, arAccount.publicId);
      totalReceivables = Math.max(0, arBal.netBalance);
    }
    if (apAccount) {
      const apBal = await AccountingService.getAccountBalance(businessPublicId, apAccount.publicId);
      totalPayables = Math.max(0, apBal.netBalance);
    }

    // 2. Contact Counts
    const [customerCount, supplierCount, allActiveContacts] = await Promise.all([
      ContactModel.countDocuments({
        businessPublicId,
        contactType: { $in: [ContactType.CUSTOMER, ContactType.BOTH] },
        status: ContactStatus.ACTIVE
      }),
      ContactModel.countDocuments({
        businessPublicId,
        contactType: { $in: [ContactType.SUPPLIER, ContactType.BOTH] },
        status: ContactStatus.ACTIVE
      }),
      ContactModel.find({ businessPublicId, status: ContactStatus.ACTIVE }).exec()
    ]);

    // 3. Count active debtors & creditors without cross-contact netting
    let activeDebtorsCount = 0;
    let activeCreditorsCount = 0;

    for (const c of allActiveContacts as IContactDocument[]) {
      const bal = await KhataService.getContactBalance(businessPublicId, c.publicId);
      if (bal.receivableDue > 0) activeDebtorsCount++;
      if (bal.payableDue > 0) activeCreditorsCount++;
    }

    // 4. Recent transactions
    const recentTxDocs = await KhataTransactionModel.find({ businessPublicId })
      .sort({ transactionDate: -1, entryNumber: -1 })
      .limit(10);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      totalReceivables,
      totalPayables,
      netBalance: Money.subtract(totalReceivables, totalPayables),
      customerCount,
      supplierCount,
      activeDebtorsCount,
      activeCreditorsCount,
      recentTransactions: recentTxDocs.map((tx) => tx.toPublic())
    };
  }
}
