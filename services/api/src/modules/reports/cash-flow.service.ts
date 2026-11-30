import {
  CurrencyCode,
  JournalStatus,
  MinorUnitAmount,
  CashMovementReport,
  CashMovementCategory
} from '@techytally/contracts';
import {
  JournalEntryModel,
  IJournalEntryDocument,
  IJournalLineDocument
} from '../accounting/journal-entry.model';
import { Money } from '../../shared/money';
import { PeriodHelper, ResolvedPeriod } from './period.helper';

export class CashFlowReportService {
  private static readonly CASH_ACCOUNT_CODES = new Set(['1000', '1010', '1020']);

  public static async generateReport(
    businessPublicId: string,
    options?: {
      preset?: string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
    }
  ): Promise<CashMovementReport> {
    const period: ResolvedPeriod = PeriodHelper.resolvePeriod(options);

    // 1. Calculate Opening Cash Balance (posted/reversal journals strictly before startUtc)
    const openingPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lt: period.startUtc },
          'lines.accountCode': { $in: Array.from(this.CASH_ACCOUNT_CODES) }
        }
      },
      { $unwind: '$lines' },
      {
        $match: {
          'lines.accountCode': { $in: Array.from(this.CASH_ACCOUNT_CODES) }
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

    const [openingAgg] = await JournalEntryModel.aggregate(openingPipeline);
    const openingDebit = openingAgg?.totalDebit || 0;
    const openingCredit = openingAgg?.totalCredit || 0;
    const openingCashMinor = Money.subtract(openingDebit, openingCredit);

    // 2. Fetch all journals touching cash within reporting period
    const rawJournals = await JournalEntryModel.find({
      businessPublicId,
      status: { $in: [JournalStatus.POSTED, JournalStatus.REVERSED] },
      transactionDate: {
        $gte: period.startUtc,
        $lte: period.endUtc
      },
      'lines.accountCode': { $in: Array.from(this.CASH_ACCOUNT_CODES) }
    }).sort({ transactionDate: 1, entryNumber: 1 });
    const periodJournals = rawJournals as unknown as IJournalEntryDocument[];

    const inflowMap = new Map<string, { amountMinor: MinorUnitAmount; count: number }>();
    const outflowMap = new Map<string, { amountMinor: MinorUnitAmount; count: number }>();

    let totalInflowMinor: MinorUnitAmount = 0;
    let totalOutflowMinor: MinorUnitAmount = 0;

    for (const jrn of periodJournals) {
      // Find cash lines in this journal
      const cashLines = jrn.lines.filter((l: IJournalLineDocument) => this.CASH_ACCOUNT_CODES.has(l.accountCode));
      const nonCashLines = jrn.lines.filter((l: IJournalLineDocument) => !this.CASH_ACCOUNT_CODES.has(l.accountCode));

      for (const cl of cashLines) {
        if (cl.debitAmount > 0) {
          // Cash Inflow: Look at non-cash credit lines or description
          const amount = cl.debitAmount;
          totalInflowMinor = Money.add(totalInflowMinor, amount);

          let category = 'Other Cash Receipts';
          const primaryCounter = nonCashLines.find((l: IJournalLineDocument) => l.creditAmount > 0);
          if (primaryCounter) {
            const code = primaryCounter.accountCode;
            if (code === '1100') category = 'Customer Collections (বকেয়া আদায়)';
            else if (code === '4000') category = 'Cash Sales Revenue (নগদ বিক্রয়)';
            else if (code === '3000') category = 'Owner Capital Investment (মালিকের মূলধন)';
            else if (code === '3900') category = 'Opening Balance Cash';
            else category = `Receipts (${primaryCounter.accountName})`;
          } else {
            // Check if transfer between cash accounts
            const counterCash = cashLines.find((l: IJournalLineDocument) => l.creditAmount > 0);
            if (counterCash) category = 'Internal Cash Transfer';
          }

          const existing = inflowMap.get(category) || { amountMinor: 0, count: 0 };
          inflowMap.set(category, {
            amountMinor: Money.add(existing.amountMinor, amount),
            count: existing.count + 1
          });
        }

        if (cl.creditAmount > 0) {
          // Cash Outflow: Look at non-cash debit lines
          const amount = cl.creditAmount;
          totalOutflowMinor = Money.add(totalOutflowMinor, amount);

          let category = 'Other Cash Payments';
          const primaryCounter = nonCashLines.find((l: IJournalLineDocument) => l.debitAmount > 0);
          if (primaryCounter) {
            const code = primaryCounter.accountCode;
            if (code === '2000') category = 'Supplier Payments (মহাজন পরিশোধ)';
            else if (code === '1200') category = 'Inventory Cash Purchases (নগদ পণ্য ক্রয়)';
            else if (code.startsWith('6') || code.startsWith('5')) category = 'Operating Expenses (পরিচালন ব্যয়)';
            else if (code === '3100') category = 'Owner Drawings (ব্যক্তিগত উত্তোলন)';
            else category = `Payments (${primaryCounter.accountName})`;
          } else {
            const counterCash = cashLines.find((l: IJournalLineDocument) => l.debitAmount > 0);
            if (counterCash) category = 'Internal Cash Transfer';
          }

          const existing = outflowMap.get(category) || { amountMinor: 0, count: 0 };
          outflowMap.set(category, {
            amountMinor: Money.add(existing.amountMinor, amount),
            count: existing.count + 1
          });
        }
      }
    }

    const inflows: CashMovementCategory[] = Array.from(inflowMap.entries()).map(
      ([category, val]) => ({
        category,
        amountMinor: val.amountMinor,
        transactionCount: val.count
      })
    );

    const outflows: CashMovementCategory[] = Array.from(outflowMap.entries()).map(
      ([category, val]) => ({
        category,
        amountMinor: val.amountMinor,
        transactionCount: val.count
      })
    );

    inflows.sort((a, b) => b.amountMinor - a.amountMinor);
    outflows.sort((a, b) => b.amountMinor - a.amountMinor);

    const netCashMovementMinor = (totalInflowMinor || 0) - (totalOutflowMinor || 0);
    const closingCashMinor = (openingCashMinor || 0) + netCashMovementMinor;

    // 3. Reconcile with GL cash accounts as of period.endUtc
    const glClosingPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: period.endUtc },
          'lines.accountCode': { $in: Array.from(this.CASH_ACCOUNT_CODES) }
        }
      },
      { $unwind: '$lines' },
      {
        $match: {
          'lines.accountCode': { $in: Array.from(this.CASH_ACCOUNT_CODES) }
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

    const [glClosingAgg] = await JournalEntryModel.aggregate(glClosingPipeline);
    const glClosingDebit = glClosingAgg?.totalDebit || 0;
    const glClosingCredit = glClosingAgg?.totalCredit || 0;
    const glCashBalanceMinor = Money.subtract(glClosingDebit, glClosingCredit);

    const differenceMinor = Math.abs(closingCashMinor - glCashBalanceMinor);
    const isReconciled = closingCashMinor === glCashBalanceMinor;

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      period: {
        preset: period.preset,
        startDate: period.startDate,
        endDate: period.endDate,
        timezone: period.timezone
      },
      generatedAt: new Date().toISOString(),
      openingCashMinor,
      inflows: {
        totalInflowMinor,
        categories: inflows
      },
      outflows: {
        totalOutflowMinor,
        categories: outflows
      },
      netCashMovementMinor,
      closingCashMinor,
      reconciliation: {
        glCashBalanceMinor,
        isReconciled,
        differenceMinor
      }
    };
  }
}
