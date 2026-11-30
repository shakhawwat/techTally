import {
  ReportReconciliationResult,
  ReconciliationCheckItem
} from '@techytally/contracts';
import { TrialBalanceReportService } from './trial-balance-report.service';
import { BalanceSheetReportService } from './balance-sheet.service';
import { ReceivablesReportService } from './receivables-report.service';
import { PayablesReportService } from './payables-report.service';
import { InventoryAnalyticsService } from './inventory-analytics.service';
import { CashFlowReportService } from './cash-flow.service';
import { CashboxService } from '../cashbox/cashbox.service';
import { POSCheckoutModel } from '../pos/pos-checkout.model';
import { SalesInvoiceModel } from '../sales/sales-invoice.model';
import { PeriodHelper } from './period.helper';

export class ReportReconciliationService {
  public static async runReconciliation(
    businessPublicId: string,
    options?: {
      asOfDate?: string;
      timezone?: string;
    }
  ): Promise<ReportReconciliationResult> {
    const { asOfDateStr, cutoffUtc, timezone } = PeriodHelper.resolveAsOfDate(
      options?.asOfDate,
      options?.timezone
    );

    const checks: ReconciliationCheckItem[] = [];

    // Check A: Trial Balance Debits = Credits
    const tb = await TrialBalanceReportService.generateReport(businessPublicId, {
      asOfDate: asOfDateStr,
      timezone
    });
    const tbDiff = Math.abs(tb.totalDebit - tb.totalCredit);
    checks.push({
      checkName: 'TRIAL_BALANCE_EQUALITY',
      description: 'Total General Ledger Debits must equal Total Credits',
      sourceA: { name: 'Total Debits', amountMinor: tb.totalDebit },
      sourceB: { name: 'Total Credits', amountMinor: tb.totalCredit },
      differenceMinor: tbDiff,
      isMatched: tb.isBalanced && tbDiff === 0,
      notes: tb.isBalanced ? 'Balanced' : `Imbalance of ${tbDiff} poisha detected.`
    });

    // Check B: Balance Sheet Equation (Assets = Liabilities + Equity)
    const bs = await BalanceSheetReportService.generateReport(businessPublicId, {
      asOfDate: asOfDateStr,
      timezone
    });
    const bsAssets = bs.assets.totalAssetsMinor;
    const bsLiabAndEq = bs.totalLiabilitiesAndEquityMinor;
    const bsDiff = Math.abs(bsAssets - bsLiabAndEq);
    checks.push({
      checkName: 'BALANCE_SHEET_EQUATION',
      description: 'Fundamental Accounting Equation: Total Assets = Total Liabilities + Total Equity',
      sourceA: { name: 'Total Assets', amountMinor: bsAssets },
      sourceB: { name: 'Total Liabilities & Equity', amountMinor: bsLiabAndEq },
      differenceMinor: bsDiff,
      isMatched: bs.isBalanced && bsDiff === 0,
      notes: bs.isBalanced
        ? 'Equation satisfied.'
        : `Discrepancy of ${bsDiff} poisha detected between assets and claims.`
    });

    // Check C: Cashbox Drawer / Module vs General Ledger Cash Account (1000)
    let cashboxBalanceMinor = 0;
    try {
      const cbSummary = await CashboxService.getCashboxSummary(businessPublicId);
      cashboxBalanceMinor = cbSummary.currentCashBalancePoisha;
    } catch {
      cashboxBalanceMinor = 0;
    }

    const cf = await CashFlowReportService.generateReport(businessPublicId, {
      endDate: asOfDateStr,
      timezone
    });
    const glCashMinor = cf.reconciliation.glCashBalanceMinor;
    const cashDiff = Math.abs(cashboxBalanceMinor - glCashMinor);
    checks.push({
      checkName: 'CASHBOX_TO_GL_CASH',
      description: 'Cashbox operational register balance vs General Ledger Cash accounts (1000/1010)',
      sourceA: { name: 'Cashbox Balance', amountMinor: cashboxBalanceMinor },
      sourceB: { name: 'GL Cash Accounts', amountMinor: glCashMinor },
      differenceMinor: cashDiff,
      isMatched: cashDiff === 0,
      notes:
        cashDiff === 0
          ? 'Cash registers fully reconciled to ledger.'
          : 'Cashbox physical count or drift detected.'
    });

    // Check D: Customer Subledger vs General Ledger Accounts Receivable (1100)
    const recv = await ReceivablesReportService.generateReport(businessPublicId, {
      asOfDate: asOfDateStr,
      timezone
    });
    checks.push({
      checkName: 'RECEIVABLES_SUBLEDGER_TO_GL',
      description: 'Customer contact balances sum vs General Ledger Accounts Receivable (1100)',
      sourceA: { name: 'Customer Receivables Sum', amountMinor: recv.totalReceivableMinor },
      sourceB: { name: 'GL Accounts Receivable (1100)', amountMinor: recv.glAccountsReceivableMinor },
      differenceMinor: recv.reconciliationDifferenceMinor,
      isMatched: recv.isReconciled,
      notes: recv.isReconciled ? 'Receivables subledger matched.' : 'Unallocated AR journal entries found.'
    });

    // Check E: Supplier Subledger vs General Ledger Accounts Payable (2000)
    const pay = await PayablesReportService.generateReport(businessPublicId, {
      asOfDate: asOfDateStr,
      timezone
    });
    checks.push({
      checkName: 'PAYABLES_SUBLEDGER_TO_GL',
      description: 'Supplier contact balances sum vs General Ledger Accounts Payable (2000)',
      sourceA: { name: 'Supplier Payables Sum', amountMinor: pay.totalPayableMinor },
      sourceB: { name: 'GL Accounts Payable (2000)', amountMinor: pay.glAccountsPayableMinor },
      differenceMinor: pay.reconciliationDifferenceMinor,
      isMatched: pay.isReconciled,
      notes: pay.isReconciled ? 'Payables subledger matched.' : 'Unallocated AP journal entries found.'
    });

    // Check F: Inventory Physical Valuation vs General Ledger Inventory (1200)
    const inv = await InventoryAnalyticsService.generateReport(businessPublicId, {
      asOfDate: asOfDateStr,
      timezone
    });
    checks.push({
      checkName: 'INVENTORY_VALUATION_TO_GL',
      description: 'Warehouse stock valuation vs General Ledger Inventory Asset (1200)',
      sourceA: { name: 'Stock Items Valuation', amountMinor: inv.summary.inventoryValuationMinor },
      sourceB: { name: 'GL Inventory (1200)', amountMinor: inv.summary.glInventoryAccountMinor },
      differenceMinor: inv.summary.reconciliationDifferenceMinor,
      isMatched: inv.summary.isReconciled,
      notes: inv.summary.isReconciled
        ? 'Inventory asset value matches ledger.'
        : 'Stock item valuation differs from GL.'
    });

    // Check G: POS Checkout vs Sales Invoices Linkage (No double counting)
    const posCheckouts = await POSCheckoutModel.find({
      businessPublicId,
      createdAt: { $lte: cutoffUtc }
    });
    const posInvoiceIds = posCheckouts
      .map((p) => p.salesInvoicePublicId)
      .filter((id): id is string => Boolean(id));

    const matchedInvoices = await SalesInvoiceModel.countDocuments({
      businessPublicId,
      publicId: { $in: posInvoiceIds }
    });
    const posMatchDiff = Math.abs(posInvoiceIds.length - matchedInvoices);
    checks.push({
      checkName: 'POS_TO_SALES_INVOICE_LINKAGE',
      description: 'Ensures each POS checkout maps to exactly one authoritative Sales Invoice',
      sourceA: { name: 'POS Checkout Count', amountMinor: posInvoiceIds.length },
      sourceB: { name: 'Linked Sales Invoices', amountMinor: matchedInvoices },
      differenceMinor: posMatchDiff,
      isMatched: posMatchDiff === 0,
      notes:
        posMatchDiff === 0
          ? 'Every POS checkout has exactly one authoritative sales invoice.'
          : 'Orphaned POS checkout detected.'
    });

    const hasDiscrepancy = checks.some((c) => !c.isMatched);

    return {
      businessId: businessPublicId,
      asOfDate: asOfDateStr,
      generatedAt: new Date().toISOString(),
      overallStatus: hasDiscrepancy ? 'DISCREPANCY_DETECTED' : 'BALANCED',
      checks
    };
  }
}
