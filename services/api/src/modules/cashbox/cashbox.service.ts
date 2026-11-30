import { ClientSession } from 'mongoose';
import {
  CurrencyCode,
  JournalSourceType,
  CashSessionStatus,
  CashTransactionType,
  MinorUnitAmount,
  CashSessionPublic,
  ExpenseCategoryPublic,
  CashTransactionItemPublic,
  CashboxSummaryPublic
} from '@techytally/contracts';
import { withTransaction } from '../../database';
import { generatePublicId } from '../../shared/id';
import { Money, MoneyError } from '../../shared/money';
import { AuditService } from '../audit/audit.service';
import { AccountModel, IAccountDocument } from '../accounting/account.model';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { AccountingService } from '../accounting/accounting.service';
import { CashSessionModel, ICashSessionDocument } from './cash-session.model';
import {
  ExpenseCategoryModel,
  DEFAULT_EXPENSE_CATEGORIES,
  IExpenseCategoryDocument
} from './expense-category.model';
import { CashVoucherModel, ICashVoucherDocument } from './cash-voucher.model';

export interface OpenSessionCommand {
  businessPublicId: string;
  openingCountedPoisha: MinorUnitAmount;
  openingNotes?: string;
  createdByUserPublicId: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface CloseSessionCommand {
  businessPublicId: string;
  sessionId?: string;
  closingCountedPoisha: MinorUnitAmount;
  closingNotes?: string;
  reconciliationNotes?: string;
  createdByUserPublicId: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface CashIncomeCommand {
  businessPublicId: string;
  amountPoisha: MinorUnitAmount;
  description: string;
  receiptNumber?: string;
  payerName?: string;
  transactionDate?: Date | string;
  idempotencyKey?: string;
  createdByUserPublicId: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface CashExpenseCommand {
  businessPublicId: string;
  categoryCode?: string;
  categoryPublicId?: string;
  amountPoisha: MinorUnitAmount;
  description: string;
  receiptNumber?: string;
  payeeName?: string;
  transactionDate?: Date | string;
  idempotencyKey?: string;
  createdByUserPublicId: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface OwnerCapitalCommand {
  businessPublicId: string;
  amountPoisha: MinorUnitAmount;
  description: string;
  transactionDate?: Date | string;
  idempotencyKey?: string;
  createdByUserPublicId: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface CashTransferCommand {
  businessPublicId: string;
  direction: 'BANK_TO_CASH' | 'CASH_TO_BANK';
  amountPoisha: MinorUnitAmount;
  description: string;
  referenceNumber?: string;
  transactionDate?: Date | string;
  idempotencyKey?: string;
  createdByUserPublicId: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface ReverseCashTransactionCommand {
  businessPublicId: string;
  voucherPublicId: string;
  reason: string;
  createdByUserPublicId: string;
  idempotencyKey?: string;
  auditMetadata?: { ipAddress?: string; userAgent?: string };
}

export interface QueryCashTransactionsOptions {
  startDate?: Date | string;
  endDate?: Date | string;
  type?: CashTransactionType;
  page?: number;
  limit?: number;
}

export class CashboxService {
  /**
   * Computes the exact UTC start and end bounds of a calendar day in Asia/Dhaka timezone (UTC+6).
   */
  public static getDhakaDayBounds(date: Date = new Date()): { startUtc: Date; endUtc: Date } {
    const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
    const dhakaLocalMs = date.getTime() + DHAKA_OFFSET_MS;
    const dhakaDate = new Date(dhakaLocalMs);

    const year = dhakaDate.getUTCFullYear();
    const month = dhakaDate.getUTCMonth();
    const day = dhakaDate.getUTCDate();

    const startUtcMs = Date.UTC(year, month, day, 0, 0, 0, 0) - DHAKA_OFFSET_MS;
    const endUtcMs = Date.UTC(year, month, day, 23, 59, 59, 999) - DHAKA_OFFSET_MS;

    return {
      startUtc: new Date(startUtcMs),
      endUtc: new Date(endUtcMs)
    };
  }

  /**
   * Resolves canonical system accounts required for Cashbox operations.
   */
  public static async resolveCanonicalAccounts(
    businessPublicId: string,
    session?: ClientSession
  ): Promise<{
    cashAccount: IAccountDocument;
    bankAccount: IAccountDocument;
    revenueAccount: IAccountDocument;
    expenseAccount: IAccountDocument;
    capitalAccount: IAccountDocument;
    drawingsAccount: IAccountDocument;
  }> {
    // 1. Ensure chart of accounts is provisioned
    let cashAccount = await AccountModel.findOne(
      { businessPublicId, accountCode: '1000' },
      null,
      { session }
    );

    if (!cashAccount) {
      await AccountingService.provisionDefaultAccounts(businessPublicId, session);
      cashAccount = await AccountModel.findOne(
        { businessPublicId, accountCode: '1000' },
        null,
        { session }
      );
    }

    if (!cashAccount) {
      throw new Error(`CANONICAL_ACCOUNT_MISSING: Cash on Hand account (1000) not found for business ${businessPublicId}.`);
    }

    const [bankAccount, revenueAccount, expenseAccount, capitalAccount, drawingsAccount] =
      await Promise.all([
        AccountModel.findOne({ businessPublicId, accountCode: '1010' }, null, { session }),
        AccountModel.findOne({ businessPublicId, accountCode: '4000' }, null, { session }),
        AccountModel.findOne({ businessPublicId, accountCode: '6000' }, null, { session }),
        AccountModel.findOne({ businessPublicId, accountCode: '3000' }, null, { session }),
        AccountModel.findOne({ businessPublicId, accountCode: '3100' }, null, { session })
      ]);

    if (!bankAccount || !revenueAccount || !expenseAccount || !capitalAccount || !drawingsAccount) {
      throw new Error(`CANONICAL_ACCOUNT_MISSING: One or more canonical accounts (1010, 4000, 6000, 3000, 3100) are missing.`);
    }

    return {
      cashAccount,
      bankAccount,
      revenueAccount,
      expenseAccount,
      capitalAccount,
      drawingsAccount
    };
  }

  /**
   * Provisions default expense categories for a business idempotently.
   */
  public static async provisionDefaultExpenseCategories(
    businessPublicId: string,
    session?: ClientSession
  ): Promise<ExpenseCategoryPublic[]> {
    const { expenseAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);

    const existingCategories = await ExpenseCategoryModel.find({ businessPublicId }, null, { session });
    const existingCodeSet = new Set(existingCategories.map((c) => c.code));

    const toInsert = DEFAULT_EXPENSE_CATEGORIES.filter((tmpl) => !existingCodeSet.has(tmpl.code)).map(
      (tmpl) => ({
        publicId: generatePublicId('expcat'),
        businessPublicId,
        name: tmpl.name,
        nameBn: tmpl.nameBn,
        code: tmpl.code,
        linkedAccountPublicId: expenseAccount.publicId,
        isActive: true,
        isSystemDefault: true,
        description: tmpl.description
      })
    );

    if (toInsert.length > 0) {
      await ExpenseCategoryModel.insertMany(toInsert, { session });
    }

    const allCategories = await ExpenseCategoryModel.find({ businessPublicId }, null, { session }).sort({ name: 1 });
    return allCategories.map((c) => c.toPublic());
  }

  /**
   * Opens a new cash drawer session.
   * Enforces that only ONE session can be open at any time for the business cash drawer.
   */
  public static async openSession(
    command: OpenSessionCommand,
    callerSession?: ClientSession
  ): Promise<CashSessionPublic> {
    const { businessPublicId, openingCountedPoisha, openingNotes, createdByUserPublicId, auditMetadata } = command;

    Money.assertValidMinorUnit(openingCountedPoisha, 'openingCountedPoisha');

    const executeWork = async (session: ClientSession): Promise<CashSessionPublic> => {
      // 1. Guard against concurrent/duplicate open sessions
      const existingOpenSession = await CashSessionModel.findOne(
        { businessPublicId, status: CashSessionStatus.OPEN },
        null,
        { session }
      );

      if (existingOpenSession) {
        throw new Error(
          `ACTIVE_SESSION_EXISTS: Cash drawer session #${existingOpenSession.sessionNumber} is currently open. You must close it before opening a new session.`
        );
      }

      // 2. Resolve canonical cash account and current GL ledger cash balance
      const { cashAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);
      const glBalance = await AccountingService.getAccountBalance(businessPublicId, cashAccount.publicId);
      const openingLedgerPoisha = glBalance.netBalance;

      // 3. Calculate initial variance (Declared Count - Ledger Balance)
      const openingVariancePoisha = Money.subtract(openingCountedPoisha, openingLedgerPoisha);

      // 4. Determine sequential session number
      const sessionCount = await CashSessionModel.countDocuments({ businessPublicId }).session(session);
      const nextSessionNumber = sessionCount + 1;

      // 5. Create new session record
      const [createdSession] = await CashSessionModel.create(
        [
          {
            publicId: generatePublicId('cses'),
            businessPublicId,
            sessionNumber: nextSessionNumber,
            cashAccountPublicId: cashAccount.publicId,
            status: CashSessionStatus.OPEN,
            openedAt: new Date(),
            openedByUserPublicId: createdByUserPublicId,
            openingCountedPoisha,
            openingLedgerPoisha,
            openingVariancePoisha,
            openingNotes: openingNotes?.trim() || undefined,
            businessTimezone: 'Asia/Dhaka',
            auditMetadata
          }
        ],
        { session }
      );

      if (!createdSession) {
        throw new Error('Failed to create cash drawer session');
      }

      // 6. Record audit log
      await AuditService.record({
        eventType: 'CASHBOX.SESSION_OPENED',
        actor: {
          userId: createdByUserPublicId,
          ipAddress: auditMetadata?.ipAddress,
          userAgent: auditMetadata?.userAgent
        },
        target: {
          businessId: businessPublicId,
          entityType: 'CashSession',
          entityId: createdSession.publicId
        },
        details: {
          sessionNumber: nextSessionNumber,
          openingCountedPoisha,
          openingLedgerPoisha,
          openingVariancePoisha
        },
        status: 'SUCCESS'
      });

      return createdSession.toPublic();
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Closes an active cash drawer session and records physical closing reconciliation.
   */
  public static async closeSession(
    command: CloseSessionCommand,
    callerSession?: ClientSession
  ): Promise<CashSessionPublic> {
    const {
      businessPublicId,
      sessionId,
      closingCountedPoisha,
      closingNotes,
      reconciliationNotes,
      createdByUserPublicId,
      auditMetadata
    } = command;

    Money.assertValidMinorUnit(closingCountedPoisha, 'closingCountedPoisha');

    const executeWork = async (session: ClientSession): Promise<CashSessionPublic> => {
      // 1. Locate session
      let targetSession: ICashSessionDocument | null = null;
      if (sessionId) {
        targetSession = await CashSessionModel.findOne(
          { businessPublicId, publicId: sessionId },
          null,
          { session }
        );
        if (!targetSession) {
          throw new Error(`SESSION_NOT_FOUND: Cash drawer session ${sessionId} was not found.`);
        }
        if (targetSession.status !== CashSessionStatus.OPEN) {
          throw new Error('SESSION_ALREADY_CLOSED: This cash drawer session is already closed.');
        }
      } else {
        targetSession = await CashSessionModel.findOne(
          { businessPublicId, status: CashSessionStatus.OPEN },
          null,
          { session }
        );
        if (!targetSession) {
          throw new Error('NO_ACTIVE_SESSION: There is no active open cash session for this business drawer.');
        }
      }

      const activeSession = targetSession;

      // 2. Fetch authoritative General Ledger cash balance as of right now
      const { cashAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);
      const glBalance = await AccountingService.getAccountBalance(businessPublicId, cashAccount.publicId);
      const closingLedgerPoisha = glBalance.netBalance;

      // 3. Compute closing variance = Actual Physical Count - Expected GL Ledger Cash
      const closingVariancePoisha = Money.subtract(closingCountedPoisha, closingLedgerPoisha);

      // 4. Update session status
      const nextStatus =
        closingVariancePoisha === 0 ? CashSessionStatus.CLOSED : CashSessionStatus.RECONCILIATION_REQUIRED;

      activeSession.status = nextStatus;
      activeSession.closedAt = new Date();
      activeSession.closedByUserPublicId = createdByUserPublicId;
      activeSession.closingCountedPoisha = closingCountedPoisha;
      activeSession.closingLedgerPoisha = closingLedgerPoisha;
      activeSession.closingVariancePoisha = closingVariancePoisha;
      activeSession.closingNotes = closingNotes?.trim() || undefined;
      activeSession.reconciliationNotes = reconciliationNotes?.trim() || undefined;

      await activeSession.save({ session });

      // 5. Audit log
      await AuditService.record({
        eventType: 'CASHBOX.SESSION_CLOSED',
        actor: {
          userId: createdByUserPublicId,
          ipAddress: auditMetadata?.ipAddress,
          userAgent: auditMetadata?.userAgent
        },
        target: {
          businessId: businessPublicId,
          entityType: 'CashSession',
          entityId: activeSession.publicId
        },
        details: {
          sessionNumber: activeSession.sessionNumber,
          closingCountedPoisha,
          closingLedgerPoisha,
          closingVariancePoisha,
          status: nextStatus
        },
        status: 'SUCCESS'
      });

      return activeSession.toPublic();
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Records direct cash sale income.
   * DR Cash on Hand (1000)
   * CR Sales Revenue (4000)
   */
  public static async recordCashIncome(
    command: CashIncomeCommand,
    callerSession?: ClientSession
  ): Promise<{ voucher: ICashVoucherDocument; journalEntryId: string }> {
    const {
      businessPublicId,
      amountPoisha,
      description,
      receiptNumber,
      payerName,
      transactionDate,
      idempotencyKey,
      createdByUserPublicId,
      auditMetadata
    } = command;

    Money.assertValidMinorUnit(amountPoisha, 'amountPoisha');
    if (amountPoisha <= 0) {
      throw new MoneyError('Amount must be greater than zero.', 'INVALID_AMOUNT');
    }

    const executeWork = async (session: ClientSession) => {
      // 1. Check idempotency on voucher
      if (idempotencyKey) {
        const existingVoucher = await CashVoucherModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingVoucher) {
          return { voucher: existingVoucher, journalEntryId: existingVoucher.journalEntryPublicId };
        }
      }

      // 2. Resolve accounts
      const { cashAccount, revenueAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);

      // Find active session if one exists
      const activeSession = await CashSessionModel.findOne(
        { businessPublicId, status: CashSessionStatus.OPEN },
        null,
        { session }
      );

      const voucherPublicId = generatePublicId('csh');

      // 3. Post General Ledger journal entry
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
          sourceType: JournalSourceType.SALE,
          sourceReference: `CASHBOX:INCOME:${voucherPublicId}`,
          description: description.trim(),
          currency: CurrencyCode.BDT,
          lines: [
            {
              accountPublicId: cashAccount.publicId,
              debitAmount: amountPoisha,
              creditAmount: 0,
              description: `Cash sale income - ${payerName || 'Direct Cash'}`
            },
            {
              accountPublicId: revenueAccount.publicId,
              debitAmount: 0,
              creditAmount: amountPoisha,
              description: `Sales revenue - ${description.trim()}`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
          createdByUserPublicId,
          auditMetadata
        },
        session
      );

      // 4. Create voucher metadata
      const [voucher] = await CashVoucherModel.create(
        [
          {
            publicId: voucherPublicId,
            businessPublicId,
            sessionPublicId: activeSession ? activeSession.publicId : null,
            journalEntryPublicId: journal.id,
            type: CashTransactionType.INCOME,
            amountPoisha,
            cashAccountPublicId: cashAccount.publicId,
            contraAccountPublicId: revenueAccount.publicId,
            description: description.trim(),
            receiptNumber: receiptNumber?.trim() || null,
            payeeOrPayerName: payerName?.trim() || null,
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            createdByUserPublicId,
            idempotencyKey: idempotencyKey || null,
            auditMetadata
          }
        ],
        { session }
      );

      if (!voucher) { throw new Error('Failed to create cash voucher'); }
      return { voucher, journalEntryId: journal.id };
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Records a cash expense voucher.
   * DR Operating Expenses (6000 or category account)
   * CR Cash on Hand (1000)
   */
  public static async recordCashExpense(
    command: CashExpenseCommand,
    callerSession?: ClientSession
  ): Promise<{ voucher: ICashVoucherDocument; journalEntryId: string }> {
    const {
      businessPublicId,
      categoryCode,
      categoryPublicId,
      amountPoisha,
      description,
      receiptNumber,
      payeeName,
      transactionDate,
      idempotencyKey,
      createdByUserPublicId,
      auditMetadata
    } = command;

    Money.assertValidMinorUnit(amountPoisha, 'amountPoisha');
    if (amountPoisha <= 0) {
      throw new MoneyError('Amount must be greater than zero.', 'INVALID_AMOUNT');
    }

    const executeWork = async (session: ClientSession) => {
      // 1. Check idempotency
      if (idempotencyKey) {
        const existingVoucher = await CashVoucherModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingVoucher) {
          return { voucher: existingVoucher, journalEntryId: existingVoucher.journalEntryPublicId };
        }
      }

      // 2. Resolve accounts and category
      const { cashAccount, expenseAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);

      let targetCategory: IExpenseCategoryDocument | null = null;
      if (categoryPublicId) {
        targetCategory = await ExpenseCategoryModel.findOne(
          { businessPublicId, publicId: categoryPublicId },
          null,
          { session }
        );
      } else if (categoryCode) {
        targetCategory = await ExpenseCategoryModel.findOne(
          { businessPublicId, code: categoryCode.toUpperCase() },
          null,
          { session }
        );
      }

      // If categories don't exist yet, provision defaults
      if (!targetCategory && categoryCode) {
        await CashboxService.provisionDefaultExpenseCategories(businessPublicId, session);
        targetCategory = await ExpenseCategoryModel.findOne(
          { businessPublicId, code: categoryCode.toUpperCase() },
          null,
          { session }
        );
      }

      const contraAccountPublicId = targetCategory?.linkedAccountPublicId || expenseAccount.publicId;

      // Find active session
      const activeSession = await CashSessionModel.findOne(
        { businessPublicId, status: CashSessionStatus.OPEN },
        null,
        { session }
      );

      const voucherPublicId = generatePublicId('csh');

      // 3. Post General Ledger journal entry
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
          sourceType: JournalSourceType.EXPENSE,
          sourceReference: `CASHBOX:EXPENSE:${voucherPublicId}`,
          description: description.trim(),
          currency: CurrencyCode.BDT,
          lines: [
            {
              accountPublicId: contraAccountPublicId,
              debitAmount: amountPoisha,
              creditAmount: 0,
              description: `Expense: ${targetCategory?.name || 'General Expense'} - ${payeeName || description.trim()}`
            },
            {
              accountPublicId: cashAccount.publicId,
              debitAmount: 0,
              creditAmount: amountPoisha,
              description: `Cash disbursement for ${targetCategory?.name || 'expense'}`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
          createdByUserPublicId,
          auditMetadata
        },
        session
      );

      // 4. Create voucher
      const [voucher] = await CashVoucherModel.create(
        [
          {
            publicId: voucherPublicId,
            businessPublicId,
            sessionPublicId: activeSession ? activeSession.publicId : null,
            journalEntryPublicId: journal.id,
            type: CashTransactionType.EXPENSE,
            amountPoisha,
            cashAccountPublicId: cashAccount.publicId,
            contraAccountPublicId,
            expenseCategoryPublicId: targetCategory ? targetCategory.publicId : null,
            expenseCategoryCode: targetCategory ? targetCategory.code : null,
            description: description.trim(),
            receiptNumber: receiptNumber?.trim() || null,
            payeeOrPayerName: payeeName?.trim() || null,
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            createdByUserPublicId,
            idempotencyKey: idempotencyKey || null,
            auditMetadata
          }
        ],
        { session }
      );

      if (!voucher) { throw new Error('Failed to create cash voucher'); }
      return { voucher, journalEntryId: journal.id };
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Records an owner capital deposit into the cash drawer.
   * DR Cash on Hand (1000)
   * CR Owner Capital (3000)
   */
  public static async recordOwnerDeposit(
    command: OwnerCapitalCommand,
    callerSession?: ClientSession
  ): Promise<{ voucher: ICashVoucherDocument; journalEntryId: string }> {
    const {
      businessPublicId,
      amountPoisha,
      description,
      transactionDate,
      idempotencyKey,
      createdByUserPublicId,
      auditMetadata
    } = command;

    Money.assertValidMinorUnit(amountPoisha, 'amountPoisha');
    if (amountPoisha <= 0) {
      throw new MoneyError('Amount must be greater than zero.', 'INVALID_AMOUNT');
    }

    const executeWork = async (session: ClientSession) => {
      if (idempotencyKey) {
        const existingVoucher = await CashVoucherModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingVoucher) {
          return { voucher: existingVoucher, journalEntryId: existingVoucher.journalEntryPublicId };
        }
      }

      const { cashAccount, capitalAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);
      const activeSession = await CashSessionModel.findOne(
        { businessPublicId, status: CashSessionStatus.OPEN },
        null,
        { session }
      );

      const voucherPublicId = generatePublicId('csh');

      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
          sourceType: JournalSourceType.OWNER_EQUITY,
          sourceReference: `CASHBOX:CAPITAL:DEPOSIT:${voucherPublicId}`,
          description: description.trim(),
          currency: CurrencyCode.BDT,
          lines: [
            {
              accountPublicId: cashAccount.publicId,
              debitAmount: amountPoisha,
              creditAmount: 0,
              description: `Owner capital cash investment`
            },
            {
              accountPublicId: capitalAccount.publicId,
              debitAmount: 0,
              creditAmount: amountPoisha,
              description: `Owner equity credit - ${description.trim()}`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
          createdByUserPublicId,
          auditMetadata
        },
        session
      );

      const [voucher] = await CashVoucherModel.create(
        [
          {
            publicId: voucherPublicId,
            businessPublicId,
            sessionPublicId: activeSession ? activeSession.publicId : null,
            journalEntryPublicId: journal.id,
            type: CashTransactionType.CAPITAL_DEPOSIT,
            amountPoisha,
            cashAccountPublicId: cashAccount.publicId,
            contraAccountPublicId: capitalAccount.publicId,
            description: description.trim(),
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            createdByUserPublicId,
            idempotencyKey: idempotencyKey || null,
            auditMetadata
          }
        ],
        { session }
      );

      if (!voucher) { throw new Error('Failed to create cash voucher'); }
      return { voucher, journalEntryId: journal.id };
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Records an owner cash withdrawal (drawings) from the cash drawer.
   * DR Owner Drawings (3100)
   * CR Cash on Hand (1000)
   */
  public static async recordOwnerWithdrawal(
    command: OwnerCapitalCommand,
    callerSession?: ClientSession
  ): Promise<{ voucher: ICashVoucherDocument; journalEntryId: string }> {
    const {
      businessPublicId,
      amountPoisha,
      description,
      transactionDate,
      idempotencyKey,
      createdByUserPublicId,
      auditMetadata
    } = command;

    Money.assertValidMinorUnit(amountPoisha, 'amountPoisha');
    if (amountPoisha <= 0) {
      throw new MoneyError('Amount must be greater than zero.', 'INVALID_AMOUNT');
    }

    const executeWork = async (session: ClientSession) => {
      if (idempotencyKey) {
        const existingVoucher = await CashVoucherModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingVoucher) {
          return { voucher: existingVoucher, journalEntryId: existingVoucher.journalEntryPublicId };
        }
      }

      const { cashAccount, drawingsAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);
      const activeSession = await CashSessionModel.findOne(
        { businessPublicId, status: CashSessionStatus.OPEN },
        null,
        { session }
      );

      const voucherPublicId = generatePublicId('csh');

      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
          sourceType: JournalSourceType.OWNER_EQUITY,
          sourceReference: `CASHBOX:CAPITAL:WITHDRAW:${voucherPublicId}`,
          description: description.trim(),
          currency: CurrencyCode.BDT,
          lines: [
            {
              accountPublicId: drawingsAccount.publicId,
              debitAmount: amountPoisha,
              creditAmount: 0,
              description: `Owner drawings withdrawal`
            },
            {
              accountPublicId: cashAccount.publicId,
              debitAmount: 0,
              creditAmount: amountPoisha,
              description: `Cash disbursement for owner drawings`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
          createdByUserPublicId,
          auditMetadata
        },
        session
      );

      const [voucher] = await CashVoucherModel.create(
        [
          {
            publicId: voucherPublicId,
            businessPublicId,
            sessionPublicId: activeSession ? activeSession.publicId : null,
            journalEntryPublicId: journal.id,
            type: CashTransactionType.CAPITAL_WITHDRAWAL,
            amountPoisha,
            cashAccountPublicId: cashAccount.publicId,
            contraAccountPublicId: drawingsAccount.publicId,
            description: description.trim(),
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            createdByUserPublicId,
            idempotencyKey: idempotencyKey || null,
            auditMetadata
          }
        ],
        { session }
      );

      if (!voucher) { throw new Error('Failed to create cash voucher'); }
      return { voucher, journalEntryId: journal.id };
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Records an inter-account transfer between Cash on Hand and Commercial Bank.
   * - BANK_TO_CASH (Cash withdrawal from bank into cashbox drawer):
   *     DR Cash on Hand (1000)
   *     CR Bank (1010)
   * - CASH_TO_BANK (Cash deposit from cashbox drawer into bank account):
   *     DR Bank (1010)
   *     CR Cash on Hand (1000)
   */
  public static async recordTransfer(
    command: CashTransferCommand,
    callerSession?: ClientSession
  ): Promise<{ voucher: ICashVoucherDocument; journalEntryId: string }> {
    const {
      businessPublicId,
      direction,
      amountPoisha,
      description,
      referenceNumber,
      transactionDate,
      idempotencyKey,
      createdByUserPublicId,
      auditMetadata
    } = command;

    Money.assertValidMinorUnit(amountPoisha, 'amountPoisha');
    if (amountPoisha <= 0) {
      throw new MoneyError('Amount must be greater than zero.', 'INVALID_AMOUNT');
    }

    const executeWork = async (session: ClientSession) => {
      if (idempotencyKey) {
        const existingVoucher = await CashVoucherModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingVoucher) {
          return { voucher: existingVoucher, journalEntryId: existingVoucher.journalEntryPublicId };
        }
      }

      const { cashAccount, bankAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId, session);
      const activeSession = await CashSessionModel.findOne(
        { businessPublicId, status: CashSessionStatus.OPEN },
        null,
        { session }
      );

      const voucherPublicId = generatePublicId('csh');
      const isBankToCash = direction === 'BANK_TO_CASH';

      const debitAccountId = isBankToCash ? cashAccount.publicId : bankAccount.publicId;
      const creditAccountId = isBankToCash ? bankAccount.publicId : cashAccount.publicId;
      const voucherType = isBankToCash ? CashTransactionType.TRANSFER_IN : CashTransactionType.TRANSFER_OUT;

      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
          sourceType: JournalSourceType.TRANSFER,
          sourceReference: `CASHBOX:TRANSFER:${direction}:${voucherPublicId}`,
          description: description.trim(),
          currency: CurrencyCode.BDT,
          lines: [
            {
              accountPublicId: debitAccountId,
              debitAmount: amountPoisha,
              creditAmount: 0,
              description: isBankToCash
                ? `Cash withdrawal from bank into cashbox drawer`
                : `Cash deposit from cashbox drawer to bank account`
            },
            {
              accountPublicId: creditAccountId,
              debitAmount: 0,
              creditAmount: amountPoisha,
              description: isBankToCash
                ? `Bank credit for cash drawer withdrawal`
                : `Cash disbursement for bank account deposit`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
          createdByUserPublicId,
          auditMetadata
        },
        session
      );

      const [voucher] = await CashVoucherModel.create(
        [
          {
            publicId: voucherPublicId,
            businessPublicId,
            sessionPublicId: activeSession ? activeSession.publicId : null,
            journalEntryPublicId: journal.id,
            type: voucherType,
            amountPoisha,
            cashAccountPublicId: cashAccount.publicId,
            contraAccountPublicId: bankAccount.publicId,
            description: description.trim(),
            receiptNumber: referenceNumber?.trim() || null,
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            createdByUserPublicId,
            idempotencyKey: idempotencyKey || null,
            auditMetadata
          }
        ],
        { session }
      );

      if (!voucher) { throw new Error('Failed to create cash voucher'); }
      return { voucher, journalEntryId: journal.id };
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Reverses an existing cashbox voucher transaction.
   * Produces an immutable compensating journal reversal.
   */
  public static async reverseCashTransaction(
    command: ReverseCashTransactionCommand,
    callerSession?: ClientSession
  ): Promise<{ voucher: ICashVoucherDocument; reversalJournalId: string }> {
    const { businessPublicId, voucherPublicId, reason, createdByUserPublicId, idempotencyKey, auditMetadata } = command;

    const executeWork = async (session: ClientSession) => {
      const voucher = await CashVoucherModel.findOne(
        { businessPublicId, publicId: voucherPublicId },
        null,
        { session }
      );

      if (!voucher) {
        throw new Error(`VOUCHER_NOT_FOUND: Cash voucher ${voucherPublicId} was not found.`);
      }

      if (voucher.isReversed) {
        throw new Error(`ALREADY_REVERSED: Cash voucher ${voucherPublicId} has already been reversed.`);
      }

      // Reverse the underlying accounting journal
      const reversalJournal = await AccountingService.reverseJournal(
        {
          businessPublicId,
          originalJournalPublicId: voucher.journalEntryPublicId,
          reversalReason: reason.trim(),
          createdByUserPublicId,
          idempotencyKey,
          auditMetadata
        },
        session
      );

      // Update voucher state
      voucher.isReversed = true;
      voucher.reversalReason = reason.trim();
      voucher.reversalJournalPublicId = reversalJournal.id;
      await voucher.save({ session });

      return { voucher, reversalJournalId: reversalJournal.id };
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Generates real-time Cashbox summary metrics:
   * - Current cash balance from General Ledger Account 1000.
   * - Today's cash inflow, outflow, and net cashflow within Asia/Dhaka boundaries.
   * - Active open session and last closed session.
   */
  public static async getCashboxSummary(businessPublicId: string): Promise<CashboxSummaryPublic> {
    const { cashAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId);

    // 1. Current authoritative cash balance from GL
    const balance = await AccountingService.getAccountBalance(businessPublicId, cashAccount.publicId);
    const currentCashBalancePoisha = balance.netBalance;

    // 2. Today's cash flow in Asia/Dhaka bounds
    const { startUtc, endUtc } = CashboxService.getDhakaDayBounds(new Date());

    const todayPipeline = [
      {
        $match: {
          businessPublicId,
          'lines.accountPublicId': cashAccount.publicId,
          transactionDate: { $gte: startUtc, $lte: endUtc }
        }
      },
      { $unwind: '$lines' },
      { $match: { 'lines.accountPublicId': cashAccount.publicId } },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' }
        }
      }
    ];

    const [todayAgg] = await JournalEntryModel.aggregate(todayPipeline);
    const todayInflowPoisha = todayAgg?.totalDebit || 0;
    const todayOutflowPoisha = todayAgg?.totalCredit || 0;
    const todayNetCashflowPoisha = Money.subtract(todayInflowPoisha, todayOutflowPoisha);

    // 3. Active open session and last closed session
    const [activeSessionDoc, lastClosedSessionDoc] = await Promise.all([
      CashSessionModel.findOne({ businessPublicId, status: CashSessionStatus.OPEN }),
      CashSessionModel.findOne({
        businessPublicId,
        status: { $in: [CashSessionStatus.CLOSED, CashSessionStatus.RECONCILIATION_REQUIRED] }
      }).sort({ closedAt: -1 })
    ]);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      currentCashBalancePoisha,
      todayInflowPoisha,
      todayOutflowPoisha,
      todayNetCashflowPoisha,
      activeSession: activeSessionDoc ? activeSessionDoc.toPublic() : null,
      lastClosedSession: lastClosedSessionDoc ? lastClosedSessionDoc.toPublic() : null,
      asOfTimestamp: new Date().toISOString()
    };
  }

  /**
   * Retrieves paginated cash transactions from authoritative General Ledger journals
   * and merges them with cash vouchers or Khata source attribution.
   */
  public static async getCashTransactions(
    businessPublicId: string,
    options: QueryCashTransactionsOptions = {}
  ): Promise<{
    items: CashTransactionItemPublic[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { cashAccount } = await CashboxService.resolveCanonicalAccounts(businessPublicId);

    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const matchFilter: Record<string, any> = {
      businessPublicId,
      'lines.accountPublicId': cashAccount.publicId
    };

    if (options.startDate || options.endDate) {
      matchFilter.transactionDate = {};
      if (options.startDate) {
        matchFilter.transactionDate.$gte = new Date(options.startDate);
      }
      if (options.endDate) {
        const end = new Date(options.endDate);
        end.setUTCHours(23, 59, 59, 999);
        matchFilter.transactionDate.$lte = end;
      }
    }

    const total = await JournalEntryModel.countDocuments(matchFilter);
    const journals = await JournalEntryModel.find(matchFilter)
      .sort({ transactionDate: -1, entryNumber: -1 })
      .skip(skip)
      .limit(limit);

    // Fetch related vouchers for metadata
    const journalPublicIds = journals.map((j) => j.publicId);
    const vouchers = await CashVoucherModel.find({
      businessPublicId,
      journalEntryPublicId: { $in: journalPublicIds }
    });
    const voucherMap = new Map<string, ICashVoucherDocument>();
    for (const v of vouchers) {
      voucherMap.set(v.journalEntryPublicId, v);
    }

    // Map journals to cash transaction items
    const items: CashTransactionItemPublic[] = [];

    for (const journal of journals) {
      const cashLine = journal.lines.find((l) => l.accountPublicId === cashAccount.publicId);
      if (!cashLine) continue;

      const isDebit = cashLine.debitAmount > 0;
      const direction: 'INFLOW' | 'OUTFLOW' = isDebit ? 'INFLOW' : 'OUTFLOW';
      const amountPoisha = isDebit ? cashLine.debitAmount : cashLine.creditAmount;

      const voucher = voucherMap.get(journal.publicId);

      // Determine transaction type and category
      let transactionType: CashTransactionType = isDebit
        ? CashTransactionType.INCOME
        : CashTransactionType.EXPENSE;

      if (voucher) {
        transactionType = voucher.type;
      } else if (journal.sourceType === JournalSourceType.PAYMENT_RECEIVED) {
        transactionType = CashTransactionType.KHATA_COLLECTION;
      } else if (journal.sourceType === JournalSourceType.PAYMENT_MADE) {
        transactionType = CashTransactionType.KHATA_PAYMENT;
      } else if (journal.sourceType === JournalSourceType.OWNER_EQUITY) {
        transactionType = isDebit
          ? CashTransactionType.CAPITAL_DEPOSIT
          : CashTransactionType.CAPITAL_WITHDRAWAL;
      } else if (journal.sourceType === JournalSourceType.TRANSFER) {
        transactionType = isDebit
          ? CashTransactionType.TRANSFER_IN
          : CashTransactionType.TRANSFER_OUT;
      }

      if (options.type && transactionType !== options.type) {
        continue;
      }

      items.push({
        id: voucher ? voucher.publicId : journal.publicId,
        businessId: journal.businessPublicId,
        journalEntryId: journal.publicId,
        sourceType: journal.sourceType,
        sourceReference: journal.sourceReference,
        transactionType,
        direction,
        amountPoisha,
        description: voucher?.description || journal.description,
        categoryName: voucher?.expenseCategoryCode || undefined,
        categoryCode: voucher?.expenseCategoryCode || undefined,
        receiptNumber: voucher?.receiptNumber || undefined,
        payeeOrPayerName: voucher?.payeeOrPayerName || undefined,
        transactionDate: journal.transactionDate.toISOString(),
        postingTimestamp: journal.postingTimestamp.toISOString(),
        isReversed: journal.status === 'REVERSED' || (voucher?.isReversed ?? false)
      });
    }

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items,
      total,
      page,
      limit,
      totalPages
    };
  }

  /**
   * Retrieves active expense categories for the business.
   */
  public static async getCategories(businessPublicId: string): Promise<ExpenseCategoryPublic[]> {
    let categories = await ExpenseCategoryModel.find({ businessPublicId, isActive: true }).sort({ name: 1 });

    if (categories.length === 0) {
      return CashboxService.provisionDefaultExpenseCategories(businessPublicId);
    }

    return categories.map((c) => c.toPublic());
  }

  /**
   * Retrieves recent sessions for audit and reconciliation review.
   */
  public static async getSessions(
    businessPublicId: string,
    options: { limit?: number; page?: number } = {}
  ): Promise<{ items: CashSessionPublic[]; total: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(50, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const [total, sessions] = await Promise.all([
      CashSessionModel.countDocuments({ businessPublicId }),
      CashSessionModel.find({ businessPublicId })
        .sort({ sessionNumber: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    return {
      items: sessions.map((s) => s.toPublic()),
      total
    };
  }
}
