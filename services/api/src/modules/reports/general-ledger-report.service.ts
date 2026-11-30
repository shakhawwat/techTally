import {
  CurrencyCode,
  JournalStatus,
  NormalBalanceSide,
  MinorUnitAmount,
  GeneralLedgerReport,
  GeneralLedgerEntry
} from '@techytally/contracts';
import {
  JournalEntryModel,
  IJournalEntryDocument
} from '../accounting/journal-entry.model';
import { AccountModel } from '../accounting/account.model';
import { ContactModel } from '../contacts/contact.model';
import { Money } from '../../shared/money';
import { PeriodHelper, ResolvedPeriod } from './period.helper';

export class GeneralLedgerReportService {
  public static async generateReport(
    businessPublicId: string,
    options: {
      accountPublicId?: string;
      accountCode?: string;
      preset?: string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
      limit?: number;
      skip?: number;
    }
  ): Promise<GeneralLedgerReport> {
    const period: ResolvedPeriod = PeriodHelper.resolvePeriod(options);

    // 1. Resolve Account
    let account = null;
    if (options.accountPublicId) {
      account = await AccountModel.findOne({
        businessPublicId,
        publicId: options.accountPublicId
      });
    } else if (options.accountCode) {
      account = await AccountModel.findOne({
        businessPublicId,
        accountCode: options.accountCode
      });
    } else {
      // Default to Cash on Hand (1000) if no account specified
      account = await AccountModel.findOne({
        businessPublicId,
        accountCode: '1000'
      });
    }

    if (!account) {
      throw new Error('ACCOUNT_NOT_FOUND: The specified general ledger account was not found.');
    }

    const isDebitNormal = account.normalBalance === NormalBalanceSide.DEBIT;

    // 2. Compute true opening balance strictly before startUtc
    const openingAggPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lt: period.startUtc },
          'lines.accountPublicId': account.publicId
        }
      },
      { $unwind: '$lines' },
      {
        $match: {
          'lines.accountPublicId': account.publicId
        }
      },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' }
        }
      }
    ];

    const [openingAgg] = await JournalEntryModel.aggregate(openingAggPipeline);
    const priorDebits: MinorUnitAmount = openingAgg?.totalDebit || 0;
    const priorCredits: MinorUnitAmount = openingAgg?.totalCredit || 0;

    let openingBalanceMinor: MinorUnitAmount;
    if (isDebitNormal) {
      openingBalanceMinor = Money.subtract(priorDebits, priorCredits);
    } else {
      openingBalanceMinor = Money.subtract(priorCredits, priorDebits);
    }

    // 3. Query all posted journal entries touching this account within the period
    const rawJournals = await JournalEntryModel.find({
      businessPublicId,
      status: { $in: [JournalStatus.POSTED, JournalStatus.REVERSED] },
      transactionDate: {
        $gte: period.startUtc,
        $lte: period.endUtc
      },
      'lines.accountPublicId': account.publicId
    }).sort({ transactionDate: 1, entryNumber: 1 });
    const journals = rawJournals as unknown as IJournalEntryDocument[];

    // Fetch contact details for attributed lines
    const contactIds = new Set<string>();
    for (const jrn of journals) {
      for (const l of jrn.lines) {
        if (l.accountPublicId === account.publicId && l.contactPublicId) {
          contactIds.add(l.contactPublicId);
        }
      }
    }

    const contacts = contactIds.size > 0
      ? await ContactModel.find({ businessPublicId, publicId: { $in: Array.from(contactIds) } })
      : [];
    const contactNameMap = new Map(contacts.map((c) => [c.publicId, c.displayName]));

    const entries: GeneralLedgerEntry[] = [];
    let runningBalance = openingBalanceMinor;
    let periodTotalDebits = 0;
    let periodTotalCredits = 0;

    for (const jrn of journals) {
      for (const line of jrn.lines) {
        if (line.accountPublicId !== account.publicId) continue;

        const debit = line.debitAmount || 0;
        const credit = line.creditAmount || 0;

        periodTotalDebits = Money.add(periodTotalDebits, debit);
        periodTotalCredits = Money.add(periodTotalCredits, credit);

        if (isDebitNormal) {
          runningBalance = Money.subtract(Money.add(runningBalance, debit), credit);
        } else {
          runningBalance = Money.subtract(Money.add(runningBalance, credit), debit);
        }

        entries.push({
          postingTimestamp: jrn.postingTimestamp.toISOString(),
          transactionDate: jrn.transactionDate.toISOString().split('T')[0] || '',
          journalId: jrn.publicId,
          entryNumber: jrn.entryNumber,
          sourceType: jrn.sourceType,
          sourceReference: jrn.sourceReference,
          description: line.description || jrn.description,
          accountCode: line.accountCode,
          accountName: line.accountName,
          debitMinor: debit,
          creditMinor: credit,
          runningBalanceMinor: runningBalance,
          contactId: line.contactPublicId || null,
          contactName: line.contactPublicId ? contactNameMap.get(line.contactPublicId) || null : null
        });
      }
    }

    const totalCount = entries.length;
    const skip = options.skip || 0;
    const limit = options.limit || 100;
    const paginatedEntries = entries.slice(skip, skip + limit);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      account: {
        accountId: account.publicId,
        accountCode: account.accountCode,
        accountName: account.name,
        accountType: account.accountType,
        normalBalance: account.normalBalance
      },
      period: {
        startDate: period.startDate,
        endDate: period.endDate,
        timezone: period.timezone
      },
      openingBalanceMinor,
      closingBalanceMinor: runningBalance,
      totalDebitsMinor: periodTotalDebits,
      totalCreditsMinor: periodTotalCredits,
      entries: paginatedEntries,
      totalCount
    };
  }
}
