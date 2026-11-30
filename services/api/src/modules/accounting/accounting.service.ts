import crypto from 'node:crypto';
import { ClientSession } from 'mongoose';
import {
  CurrencyCode,
  JournalSourceType,
  JournalStatus,
  NormalBalanceSide,
  MinorUnitAmount,
  AccountPublic,
  JournalEntryPublic,
  AccountBalancePublic,
  TrialBalancePublic,
  TrialBalanceEntryPublic
} from '@techytally/contracts';
import { AccountModel, IAccountDocument } from './account.model';
import { JournalEntryModel, IJournalLineDocument } from './journal-entry.model';
import { DEFAULT_CHART_OF_ACCOUNTS } from './chart-of-accounts.default';
import { Money, MoneyError } from '../../shared/money';
import { withTransaction } from '../../database';
import { AuditService } from '../audit/audit.service';

export interface PostJournalLineInput {
  accountPublicId: string;
  debitAmount: MinorUnitAmount; // integer minor units
  creditAmount: MinorUnitAmount; // integer minor units
  contactPublicId?: string | null;
  description?: string;
}

export interface PostJournalCommand {
  businessPublicId: string;
  transactionDate?: Date | string; // defaults to now
  sourceType: JournalSourceType;
  sourceReference: string;
  description: string;
  currency?: CurrencyCode;
  lines: PostJournalLineInput[];
  idempotencyKey?: string;
  createdByUserPublicId: string;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
}

export interface ReverseJournalCommand {
  businessPublicId: string;
  originalJournalPublicId: string;
  reversalReason: string;
  createdByUserPublicId: string;
  idempotencyKey?: string;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
}

export class AccountingService {
  /**
   * Computes a deterministic SHA-256 hash of posting payload to verify idempotency consistency.
   */
  private static computePayloadHash(command: PostJournalCommand): string {
    const canonical = {
      biz: command.businessPublicId,
      srcType: command.sourceType,
      srcRef: command.sourceReference,
      desc: command.description,
      curr: command.currency || CurrencyCode.BDT,
      lines: command.lines.map((l) => ({
        acc: l.accountPublicId,
        deb: l.debitAmount,
        crd: l.creditAmount,
        con: l.contactPublicId || null
      }))
    };
    return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
  }

  /**
   * Provisions the default chart of accounts idempotently for a given business tenant.
   * Can be safely executed multiple times without creating duplicates or overwriting existing accounts.
   */
  public static async provisionDefaultAccounts(
    businessPublicId: string,
    session?: ClientSession
  ): Promise<AccountPublic[]> {
    if (!businessPublicId || !businessPublicId.startsWith('biz_')) {
      throw new Error('Valid businessPublicId is required for account provisioning.');
    }

    const existingAccounts = await AccountModel.find({ businessPublicId }, null, { session });
    const existingCodeSet = new Set(existingAccounts.map((a) => a.accountCode));

    const toInsert = DEFAULT_CHART_OF_ACCOUNTS.filter((tmpl) => !existingCodeSet.has(tmpl.code)).map(
      (tmpl) => ({
        businessPublicId,
        accountCode: tmpl.code,
        name: tmpl.name,
        accountType: tmpl.type,
        normalBalance: tmpl.normalBalance,
        currency: CurrencyCode.BDT,
        isActive: true,
        isSystemControlled: true,
        description: tmpl.description
      })
    );

    if (toInsert.length > 0) {
      await AccountModel.insertMany(toInsert, { session });
    }

    const allAccounts = await AccountModel.find({ businessPublicId }, null, {
      session,
      sort: { accountCode: 1 }
    });
    return allAccounts.map((a) => a.toPublic());
  }

  /**
   * Core posting engine.
   * Enforces all accounting invariants, multi-document ACID transactions,
   * account ownership validation, and idempotency guarantees.
   */
  public static async postJournal(
    command: PostJournalCommand,
    callerSession?: ClientSession
  ): Promise<JournalEntryPublic> {
    const { businessPublicId, createdByUserPublicId } = command;
    const currency = command.currency || CurrencyCode.BDT;

    // Invariant 1: At least 2 lines required
    if (!Array.isArray(command.lines) || command.lines.length < 2) {
      throw new MoneyError('Journal entry must contain at least 2 lines.', 'INVALID_JOURNAL_LINES');
    }

    // Invariant 2: Positive money validation & Debits == Credits
    let totalDebit = 0;
    let totalCredit = 0;

    for (let i = 0; i < command.lines.length; i++) {
      const line = command.lines[i];
      if (!line) {
        throw new MoneyError(`Line ${i + 1} is undefined.`, 'INVALID_JOURNAL_LINES');
      }
      Money.assertValidMinorUnit(line.debitAmount, `Line ${i + 1} debitAmount`);
      Money.assertValidMinorUnit(line.creditAmount, `Line ${i + 1} creditAmount`);

      if (line.debitAmount === 0 && line.creditAmount === 0) {
        throw new MoneyError(
          `Line ${i + 1} must have a non-zero debit or credit amount.`,
          'ZERO_LINE_AMOUNT'
        );
      }
      if (line.debitAmount > 0 && line.creditAmount > 0) {
        throw new MoneyError(
          `Line ${i + 1} cannot have both debit and credit amounts.`,
          'CONFLICTING_LINE_AMOUNTS'
        );
      }

      totalDebit = Money.add(totalDebit, line.debitAmount);
      totalCredit = Money.add(totalCredit, line.creditAmount);
    }

    if (totalDebit !== totalCredit) {
      throw new MoneyError(
        `Journal entry is unbalanced. Total debits (${totalDebit}) must equal total credits (${totalCredit}).`,
        'UNBALANCED_JOURNAL_ENTRY'
      );
    }

    const payloadHash = AccountingService.computePayloadHash(command);

    // Run within ACID transaction boundary
    const executeWork = async (session: ClientSession): Promise<JournalEntryPublic> => {
      // Step A: Idempotency check
      if (command.idempotencyKey) {
        const existing = await JournalEntryModel.findOne(
          {
            businessPublicId,
            idempotencyKey: command.idempotencyKey
          },
          null,
          { session }
        );

        if (existing) {
          if (existing.idempotencyPayloadHash && existing.idempotencyPayloadHash !== payloadHash) {
            throw new Error(
              'IDEMPOTENCY_CONFLICT: An operation with this idempotency key already exists with a different payload.'
            );
          }
          return existing.toPublic();
        }
      }

      // Step B: Source reference duplicate check
      const duplicateSource = await JournalEntryModel.findOne(
        {
          businessPublicId,
          sourceType: command.sourceType,
          sourceReference: command.sourceReference
        },
        null,
        { session }
      );

      if (duplicateSource) {
        throw new Error(
          `DUPLICATE_SOURCE_POSTING: Journal already exists for source [${command.sourceType}:${command.sourceReference}].`
        );
      }

      // Step C: Validate account existence, business ownership, and active status
      const accountPublicIds = Array.from(new Set(command.lines.map((l) => l.accountPublicId)));
      const accounts = await AccountModel.find(
        {
          businessPublicId,
          publicId: { $in: accountPublicIds }
        },
        null,
        { session }
      );

      if (accounts.length !== accountPublicIds.length) {
        const foundSet = new Set(accounts.map((a) => a.publicId));
        const missing = accountPublicIds.filter((id) => !foundSet.has(id));
        throw new Error(
          `TENANT_ACCOUNT_MISMATCH: One or more referenced accounts [${missing.join(', ')}] do not exist or belong to another business.`
        );
      }

      const accountMap = new Map<string, IAccountDocument>();
      for (const acc of accounts) {
        if (!acc.isActive) {
          throw new Error(`INACTIVE_ACCOUNT: Account ${acc.accountCode} (${acc.name}) is inactive and cannot accept postings.`);
        }
        accountMap.set(acc.publicId, acc);
      }

      // Step D: Calculate sequential entryNumber atomically
      const lastEntry = await JournalEntryModel.findOne(
        { businessPublicId },
        { entryNumber: 1 },
        { sort: { entryNumber: -1 }, session }
      );
      const nextEntryNumber = (lastEntry?.entryNumber || 0) + 1;

      // Step E: Build journal line documents
      const journalLines: IJournalLineDocument[] = command.lines.map((line, idx) => {
        const acc = accountMap.get(line.accountPublicId)!;
        return {
          lineNumber: idx + 1,
          accountPublicId: acc.publicId,
          accountCode: acc.accountCode,
          accountName: acc.name,
          debitAmount: line.debitAmount,
          creditAmount: line.creditAmount,
          contactPublicId: line.contactPublicId || null,
          description: line.description?.trim() || command.description.trim()
        };
      });

      // Step F: Persist JournalEntry
      const parsedDate = command.transactionDate ? new Date(command.transactionDate) : new Date();

      const createdDocs = await JournalEntryModel.create(
        [
          {
            businessPublicId,
            entryNumber: nextEntryNumber,
            transactionDate: parsedDate,
            postingTimestamp: new Date(),
            sourceType: command.sourceType,
            sourceReference: command.sourceReference.trim(),
            description: command.description.trim(),
            currency,
            totalDebit,
            totalCredit,
            lines: journalLines,
            status: JournalStatus.POSTED,
            idempotencyKey: command.idempotencyKey || null,
            idempotencyPayloadHash: payloadHash,
            createdByUserPublicId,
            auditMetadata: {
              ipAddress: command.auditMetadata?.ipAddress,
              userAgent: command.auditMetadata?.userAgent
            }
          }
        ],
        { session }
      );
      const created = createdDocs[0];
      if (!created) {
        throw new Error('FAILED_TO_CREATE_JOURNAL_ENTRY');
      }

      // Step G: Record immutable audit trail
      await AuditService.record({
        eventType: 'ACCOUNTING.JOURNAL_POSTED',
        actor: {
          userId: createdByUserPublicId,
          ipAddress: command.auditMetadata?.ipAddress,
          userAgent: command.auditMetadata?.userAgent
        },
        target: {
          businessId: businessPublicId,
          entityType: 'JournalEntry',
          entityId: created.publicId
        },
        details: {
          entryNumber: nextEntryNumber,
          sourceType: command.sourceType,
          sourceReference: command.sourceReference,
          totalDebit,
          totalCredit,
          lineCount: journalLines.length
        },
        status: 'SUCCESS'
      });

      return created.toPublic();
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Reverses an existing posted journal entry with a balanced compensating journal.
   * Guarantees immutability of the original entry, inverts debits/credits,
   * prevents duplicate reversals, and links the entries bidirectionally.
   */
  public static async reverseJournal(
    command: ReverseJournalCommand,
    callerSession?: ClientSession
  ): Promise<JournalEntryPublic> {
    const { businessPublicId, originalJournalPublicId, reversalReason, createdByUserPublicId } = command;

    if (!reversalReason || reversalReason.trim().length < 3) {
      throw new Error('A detailed reversalReason (min 3 characters) is required for audit compliance.');
    }

    const executeWork = async (session: ClientSession): Promise<JournalEntryPublic> => {
      // 1. Fetch target journal entry within business tenant
      const original = await JournalEntryModel.findOne(
        {
          businessPublicId,
          publicId: originalJournalPublicId
        },
        null,
        { session }
      );

      if (!original) {
        throw new Error(`JOURNAL_NOT_FOUND: Journal ${originalJournalPublicId} was not found in this business.`);
      }

      if (original.status === JournalStatus.REVERSED || original.reversedByJournalPublicId) {
        throw new Error(`ALREADY_REVERSED: Journal ${originalJournalPublicId} has already been reversed.`);
      }

      if (original.sourceType === JournalSourceType.REVERSAL) {
        throw new Error('INVALID_OPERATION: Cannot reverse a reversal journal entry.');
      }

      // 2. Build inverted lines: swap debits and credits
      const invertedLines: PostJournalLineInput[] = original.lines.map((line) => ({
        accountPublicId: line.accountPublicId,
        debitAmount: line.creditAmount, // Inverted!
        creditAmount: line.debitAmount, // Inverted!
        contactPublicId: line.contactPublicId,
        description: `Reversal of Entry #${original.entryNumber} - ${line.description || original.description}`
      }));

      // 3. Post compensating journal entry
      const reversalJournal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: new Date(),
          sourceType: JournalSourceType.REVERSAL,
          sourceReference: `REV-${original.publicId}`,
          description: `Compensating reversal of #${original.entryNumber}: ${reversalReason.trim()}`,
          currency: original.currency,
          lines: invertedLines,
          idempotencyKey: command.idempotencyKey,
          createdByUserPublicId,
          auditMetadata: command.auditMetadata
        },
        session
      );

      // 4. Update bidirectional linkage atomically
      await JournalEntryModel.updateOne(
        { publicId: reversalJournal.id },
        {
          $set: {
            reversalOfJournalPublicId: original.publicId,
            reversalReason: reversalReason.trim()
          }
        },
        { session }
      );

      await JournalEntryModel.updateOne(
        { publicId: original.publicId },
        {
          $set: {
            status: JournalStatus.REVERSED,
            reversedByJournalPublicId: reversalJournal.id
          }
        },
        { session }
      );

      // 5. Audit log
      await AuditService.record({
        eventType: 'ACCOUNTING.JOURNAL_REVERSED',
        actor: {
          userId: createdByUserPublicId,
          ipAddress: command.auditMetadata?.ipAddress,
          userAgent: command.auditMetadata?.userAgent
        },
        target: {
          businessId: businessPublicId,
          entityType: 'JournalEntry',
          entityId: original.publicId
        },
        details: {
          originalEntryNumber: original.entryNumber,
          reversalJournalId: reversalJournal.id,
          reason: reversalReason
        },
        status: 'SUCCESS'
      });

      // Refetch reversal with updated links
      const updatedReversal = await JournalEntryModel.findOne(
        { publicId: reversalJournal.id },
        null,
        { session }
      );
      return updatedReversal!.toPublic();
    };

    if (callerSession) {
      return executeWork(callerSession);
    }
    return withTransaction(executeWork);
  }

  /**
   * Calculates real-time account balance from posted journal lines.
   * Balance is calculated as:
   * - Debit-normal accounts (ASSET, EXPENSE): Debits - Credits
   * - Credit-normal accounts (LIABILITY, EQUITY, INCOME): Credits - Debits
   */
  public static async getAccountBalance(
    businessPublicId: string,
    accountPublicId: string,
    options?: { asOfDate?: Date | string }
  ): Promise<AccountBalancePublic> {
    const account = await AccountModel.findOne({
      businessPublicId,
      publicId: accountPublicId
    });

    if (!account) {
      throw new Error(`ACCOUNT_NOT_FOUND: Account ${accountPublicId} was not found in this business.`);
    }

    const matchFilter: Record<string, any> = {
      businessPublicId,
      'lines.accountPublicId': account.publicId
    };

    if (options?.asOfDate) {
      const parsedDate = new Date(options.asOfDate);
      // Include all entries up to end of selected day (23:59:59.999 UTC)
      parsedDate.setUTCHours(23, 59, 59, 999);
      matchFilter.transactionDate = { $lte: parsedDate };
    }

    const pipeline = [
      { $match: matchFilter },
      { $unwind: '$lines' },
      { $match: { 'lines.accountPublicId': account.publicId } },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' },
          count: { $sum: 1 }
        }
      }
    ];

    const [aggregate] = await JournalEntryModel.aggregate(pipeline);

    const totalDebit: MinorUnitAmount = aggregate?.totalDebit || 0;
    const totalCredit: MinorUnitAmount = aggregate?.totalCredit || 0;
    const transactionCount = aggregate?.count || 0;

    let netBalance: MinorUnitAmount;
    if (account.normalBalance === NormalBalanceSide.DEBIT) {
      netBalance = Money.subtract(totalDebit, totalCredit);
    } else {
      netBalance = Money.subtract(totalCredit, totalDebit);
    }

    return {
      accountId: account.publicId,
      accountCode: account.accountCode,
      accountName: account.name,
      accountType: account.accountType,
      normalBalance: account.normalBalance,
      currency: account.currency,
      totalDebit,
      totalCredit,
      netBalance,
      normalBalanceDirection: account.normalBalance,
      transactionCount,
      asOfDate: options?.asOfDate ? new Date(options.asOfDate).toISOString().split('T')[0] : undefined
    };
  }

  /**
   * Generates a comprehensive trial balance for all accounts in the business.
   * Asserts the fundamental accounting equation: Total Debits == Total Credits.
   */
  public static async getTrialBalance(
    businessPublicId: string,
    options?: { asOfDate?: Date | string }
  ): Promise<TrialBalancePublic> {
    const accounts = await AccountModel.find({
      businessPublicId,
      isActive: true
    }).sort({ accountCode: 1 });

    const entries: TrialBalanceEntryPublic[] = [];
    let trialTotalDebit = 0;
    let trialTotalCredit = 0;

    for (const acc of accounts) {
      const bal = await AccountingService.getAccountBalance(businessPublicId, acc.publicId, options);
      if (bal.totalDebit === 0 && bal.totalCredit === 0) {
        continue; // Omit zero-balance accounts from concise trial balance
      }

      let debitBalance = 0;
      let creditBalance = 0;

      if (bal.normalBalance === NormalBalanceSide.DEBIT) {
        if (bal.netBalance >= 0) {
          debitBalance = bal.netBalance;
        } else {
          creditBalance = Math.abs(bal.netBalance);
        }
      } else {
        if (bal.netBalance >= 0) {
          creditBalance = bal.netBalance;
        } else {
          debitBalance = Math.abs(bal.netBalance);
        }
      }

      entries.push({
        accountId: acc.publicId,
        accountCode: acc.accountCode,
        accountName: acc.name,
        accountType: acc.accountType,
        debitBalance,
        creditBalance
      });

      trialTotalDebit = Money.add(trialTotalDebit, debitBalance);
      trialTotalCredit = Money.add(trialTotalCredit, creditBalance);
    }

    const isBalanced = trialTotalDebit === trialTotalCredit;

    const asOfStr = options?.asOfDate
      ? new Date(options.asOfDate).toISOString().split('T')[0] || ''
      : new Date().toISOString().split('T')[0] || '';

    return {
      businessId: businessPublicId,
      asOfDate: asOfStr,
      currency: CurrencyCode.BDT,
      entries,
      totalDebit: trialTotalDebit,
      totalCredit: trialTotalCredit,
      isBalanced
    };
  }
}
