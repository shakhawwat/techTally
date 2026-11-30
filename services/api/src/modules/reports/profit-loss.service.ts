import {
  CurrencyCode,
  AccountType,
  NormalBalanceSide,
  MinorUnitAmount,
  ProfitLossStatement,
  ReportAccountLine
} from '@techytally/contracts';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { AccountModel } from '../accounting/account.model';
import { Money } from '../../shared/money';
import { PeriodHelper, ResolvedPeriod } from './period.helper';

export class ProfitLossReportService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      preset?: string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
    }
  ): Promise<ProfitLossStatement> {
    const period: ResolvedPeriod = PeriodHelper.resolvePeriod(options);

    // 1. Fetch all accounts for this business to classify lines correctly
    const accounts = await AccountModel.find({ businessPublicId, isActive: true });
    const accountMap = new Map(accounts.map((a) => [a.publicId, a]));

    // 2. Aggregate all posted journal lines within the reporting period
    const pipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: {
            $gte: period.startUtc,
            $lte: period.endUtc
          }
        }
      },
      { $unwind: '$lines' },
      {
        $group: {
          _id: '$lines.accountPublicId',
          accountCode: { $first: '$lines.accountCode' },
          accountName: { $first: '$lines.accountName' },
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' },
          count: { $sum: 1 }
        }
      }
    ];

    const aggregatedLines = await JournalEntryModel.aggregate(pipeline);

    const revenueLines: ReportAccountLine[] = [];
    let totalRevenueMinor: MinorUnitAmount = 0;

    const cogsLines: ReportAccountLine[] = [];
    let totalCogsMinor: MinorUnitAmount = 0;

    const operatingExpenseLines: ReportAccountLine[] = [];
    let totalExpensesMinor: MinorUnitAmount = 0;

    const otherIncomeLines: ReportAccountLine[] = [];
    let totalOtherIncomeMinor: MinorUnitAmount = 0;

    const otherExpenseLines: ReportAccountLine[] = [];
    let totalOtherExpensesMinor: MinorUnitAmount = 0;

    for (const line of aggregatedLines) {
      const account = accountMap.get(line._id);
      const accType = account?.accountType;
      const normalBal = account?.normalBalance || NormalBalanceSide.DEBIT;
      const code = line.accountCode;

      // Only INCOME and EXPENSE accounts belong in Profit & Loss
      if (accType === AccountType.INCOME) {
        // Income is credit-normal: Net amount = Credits - Debits
        // Contra-revenue (e.g., 4100 Sales Returns) has NormalBalanceSide.DEBIT -> Debits - Credits
        let netAmount: MinorUnitAmount;
        if (normalBal === NormalBalanceSide.DEBIT) {
          netAmount = (line.totalDebit || 0) - (line.totalCredit || 0);
          totalRevenueMinor -= netAmount;
        } else {
          netAmount = (line.totalCredit || 0) - (line.totalDebit || 0);
          totalRevenueMinor += netAmount;
        }

        revenueLines.push({
          accountId: line._id,
          accountCode: line.accountCode,
          accountName: line.accountName,
          accountType: AccountType.INCOME,
          amountMinor: netAmount,
          formattedAmount: Money.formatMinorToDecimal(netAmount)
        });
      } else if (accType === AccountType.EXPENSE) {
        // Expense is debit-normal: Net amount = Debits - Credits
        const netAmount = (line.totalDebit || 0) - (line.totalCredit || 0);

        if (code === '5000' || code.startsWith('5')) {
          // Cost of Goods Sold / Direct Costs
          totalCogsMinor += netAmount;
          cogsLines.push({
            accountId: line._id,
            accountCode: line.accountCode,
            accountName: line.accountName,
            accountType: AccountType.EXPENSE,
            amountMinor: netAmount,
            formattedAmount: Money.formatMinorToDecimal(netAmount)
          });
        } else if (code.startsWith('6') || code.startsWith('7')) {
          // Operating Expenses
          totalExpensesMinor += netAmount;
          operatingExpenseLines.push({
            accountId: line._id,
            accountCode: line.accountCode,
            accountName: line.accountName,
            accountType: AccountType.EXPENSE,
            amountMinor: netAmount,
            formattedAmount: Money.formatMinorToDecimal(netAmount)
          });
        } else {
          // Other non-operating expenses
          totalOtherExpensesMinor += netAmount;
          otherExpenseLines.push({
            accountId: line._id,
            accountCode: line.accountCode,
            accountName: line.accountName,
            accountType: AccountType.EXPENSE,
            amountMinor: netAmount,
            formattedAmount: Money.formatMinorToDecimal(netAmount)
          });
        }
      }
    }

    // Sort line items deterministically by accountCode
    revenueLines.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    cogsLines.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    operatingExpenseLines.sort((a, b) => a.accountCode.localeCompare(b.accountCode));

    // Gross Profit = Net Revenue - COGS
    const grossProfitMinor = (totalRevenueMinor || 0) - (totalCogsMinor || 0);

    // Net Operating Income = Gross Profit - Operating Expenses
    const netOperatingIncomeMinor = grossProfitMinor - (totalExpensesMinor || 0);

    // Net Profit = Net Operating Income + Other Income - Other Expenses
    const netProfitMinor = (netOperatingIncomeMinor + (totalOtherIncomeMinor || 0)) - (totalOtherExpensesMinor || 0);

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
      revenue: {
        accounts: revenueLines,
        totalRevenueMinor
      },
      costOfGoodsSold: {
        accounts: cogsLines,
        totalCogsMinor
      },
      grossProfitMinor,
      operatingExpenses: {
        accounts: operatingExpenseLines,
        totalExpensesMinor
      },
      netOperatingIncomeMinor,
      otherIncome: {
        accounts: otherIncomeLines,
        totalOtherIncomeMinor
      },
      otherExpenses: {
        accounts: otherExpenseLines,
        totalOtherExpensesMinor
      },
      netProfitMinor
    };
  }
}
