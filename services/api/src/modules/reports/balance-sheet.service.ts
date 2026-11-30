import {
  CurrencyCode,
  AccountType,
  NormalBalanceSide,
  MinorUnitAmount,
  BalanceSheetStatement,
  ReportAccountLine
} from '@techytally/contracts';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { AccountModel } from '../accounting/account.model';
import { Money } from '../../shared/money';
import { PeriodHelper } from './period.helper';

export class BalanceSheetReportService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      asOfDate?: string;
      timezone?: string;
    }
  ): Promise<BalanceSheetStatement> {
    const { asOfDateStr, cutoffUtc, timezone } = PeriodHelper.resolveAsOfDate(
      options?.asOfDate,
      options?.timezone
    );

    // 1. Fetch all accounts for business
    const accounts = await AccountModel.find({ businessPublicId, isActive: true });
    const accountMap = new Map(accounts.map((a) => [a.publicId, a]));

    // 2. Aggregate all posted journal lines up to the as-of cutoff date
    const pipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: cutoffUtc }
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

    const currentAssets: ReportAccountLine[] = [];
    const nonCurrentAssets: ReportAccountLine[] = [];
    let totalAssetsMinor: MinorUnitAmount = 0;

    const currentLiabilities: ReportAccountLine[] = [];
    const nonCurrentLiabilities: ReportAccountLine[] = [];
    let totalLiabilitiesMinor: MinorUnitAmount = 0;

    const contributedCapital: ReportAccountLine[] = [];
    const openingBalanceEquity: ReportAccountLine[] = [];
    const drawings: ReportAccountLine[] = [];
    const retainedEarnings: ReportAccountLine[] = [];
    let recordedEquityMinor: MinorUnitAmount = 0;

    // Track total revenue and expenses for unclosed earnings calculation
    let cumulativeRevenueMinor: MinorUnitAmount = 0;
    let cumulativeExpenseMinor: MinorUnitAmount = 0;

    for (const line of aggregatedLines) {
      const account = accountMap.get(line._id);
      const accType = account?.accountType;
      const normalBal = account?.normalBalance || NormalBalanceSide.DEBIT;
      const code = line.accountCode;

      if (accType === AccountType.ASSET) {
        // Asset accounts are debit normal: Debits - Credits
        const netAmount = (line.totalDebit || 0) - (line.totalCredit || 0);
        totalAssetsMinor += netAmount;

        const assetLine: ReportAccountLine = {
          accountId: line._id,
          accountCode: line.accountCode,
          accountName: line.accountName,
          accountType: AccountType.ASSET,
          amountMinor: netAmount,
          formattedAmount: Money.formatMinorToDecimal(netAmount)
        };

        if (code.startsWith('10') || code.startsWith('11') || code.startsWith('12')) {
          currentAssets.push(assetLine);
        } else {
          nonCurrentAssets.push(assetLine);
        }
      } else if (accType === AccountType.LIABILITY) {
        // Liability accounts are credit normal: Credits - Debits
        const netAmount = (line.totalCredit || 0) - (line.totalDebit || 0);
        totalLiabilitiesMinor += netAmount;

        const liabilityLine: ReportAccountLine = {
          accountId: line._id,
          accountCode: line.accountCode,
          accountName: line.accountName,
          accountType: AccountType.LIABILITY,
          amountMinor: netAmount,
          formattedAmount: Money.formatMinorToDecimal(netAmount)
        };

        if (code.startsWith('20') || code.startsWith('21')) {
          currentLiabilities.push(liabilityLine);
        } else {
          nonCurrentLiabilities.push(liabilityLine);
        }
      } else if (accType === AccountType.EQUITY) {
        if (code === '3100' || normalBal === NormalBalanceSide.DEBIT) {
          // Contra-equity (Owner Drawings): Net = Debits - Credits. Reduces total equity.
          const netDrawings = (line.totalDebit || 0) - (line.totalCredit || 0);
          recordedEquityMinor -= netDrawings;
          drawings.push({
            accountId: line._id,
            accountCode: line.accountCode,
            accountName: line.accountName,
            accountType: AccountType.EQUITY,
            amountMinor: -netDrawings, // represented as negative in equity
            formattedAmount: Money.formatMinorToDecimal(-netDrawings)
          });
        } else {
          // Standard equity: Net = Credits - Debits
          const netAmount = (line.totalCredit || 0) - (line.totalDebit || 0);
          recordedEquityMinor += netAmount;

          const eqLine: ReportAccountLine = {
            accountId: line._id,
            accountCode: line.accountCode,
            accountName: line.accountName,
            accountType: AccountType.EQUITY,
            amountMinor: netAmount,
            formattedAmount: Money.formatMinorToDecimal(netAmount)
          };

          if (code === '3000') {
            contributedCapital.push(eqLine);
          } else if (code === '3900') {
            openingBalanceEquity.push(eqLine);
          } else {
            retainedEarnings.push(eqLine);
          }
        }
      } else if (accType === AccountType.INCOME) {
        // Accumulate cumulative revenue (Credits - Debits for standard revenue, Debits - Credits for contra)
        if (normalBal === NormalBalanceSide.DEBIT) {
          const returns = (line.totalDebit || 0) - (line.totalCredit || 0);
          cumulativeRevenueMinor -= returns;
        } else {
          const rev = (line.totalCredit || 0) - (line.totalDebit || 0);
          cumulativeRevenueMinor += rev;
        }
      } else if (accType === AccountType.EXPENSE) {
        // Accumulate cumulative expenses (Debits - Credits)
        const exp = (line.totalDebit || 0) - (line.totalCredit || 0);
        cumulativeExpenseMinor += exp;
      }
    }

    // Sort lines by account code
    currentAssets.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    nonCurrentAssets.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    currentLiabilities.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    nonCurrentLiabilities.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    contributedCapital.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
    openingBalanceEquity.sort((a, b) => a.accountCode.localeCompare(b.accountCode));

    // Current period earnings = Cumulative revenue - Cumulative expenses up to the as-of date
    const currentPeriodEarningsMinor = cumulativeRevenueMinor - cumulativeExpenseMinor;

    // Total Equity = Recorded Equity Accounts + Current Period Earnings
    const totalEquityMinor = recordedEquityMinor + currentPeriodEarningsMinor;

    // Total Liabilities + Equity
    const totalLiabilitiesAndEquityMinor = totalLiabilitiesMinor + totalEquityMinor;

    // Equation check: Assets = Liabilities + Equity
    const isBalanced = totalAssetsMinor === totalLiabilitiesAndEquityMinor;
    const discrepancyMinor = Math.abs(totalAssetsMinor - totalLiabilitiesAndEquityMinor);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      asOfDate: asOfDateStr,
      timezone,
      generatedAt: new Date().toISOString(),
      assets: {
        currentAssets,
        nonCurrentAssets,
        totalAssetsMinor
      },
      liabilities: {
        currentLiabilities,
        nonCurrentLiabilities,
        totalLiabilitiesMinor
      },
      equity: {
        contributedCapital,
        openingBalanceEquity,
        drawings,
        retainedEarnings,
        currentPeriodEarningsMinor,
        totalEquityMinor
      },
      totalLiabilitiesAndEquityMinor,
      isBalanced,
      discrepancyMinor
    };
  }
}
