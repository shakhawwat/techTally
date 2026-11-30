/**
 * @techytally/contracts - Financial Reporting & Analytics Contracts
 */

import { AccountType, NormalBalanceSide } from './accounting';
import { CurrencyCode, MinorUnitAmount } from './index';

export enum ReportPeriodPreset {
  TODAY = 'TODAY',
  YESTERDAY = 'YESTERDAY',
  THIS_WEEK = 'THIS_WEEK',
  LAST_WEEK = 'LAST_WEEK',
  THIS_MONTH = 'THIS_MONTH',
  LAST_MONTH = 'LAST_MONTH',
  THIS_YEAR = 'THIS_YEAR',
  ALL_TIME = 'ALL_TIME',
  CUSTOM = 'CUSTOM'
}

export interface ReportDateRange {
  startDate: string; // ISO date YYYY-MM-DD
  endDate: string; // ISO date YYYY-MM-DD
  timezone: string;
}

export interface ReportAccountLine {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  amountMinor: MinorUnitAmount;
  formattedAmount: string;
}

// 1. Profit & Loss Statement
export interface ProfitLossStatement {
  businessId: string;
  currency: CurrencyCode;
  period: {
    preset?: ReportPeriodPreset;
    startDate: string;
    endDate: string;
    timezone: string;
  };
  generatedAt: string;
  revenue: {
    accounts: ReportAccountLine[];
    totalRevenueMinor: MinorUnitAmount;
  };
  costOfGoodsSold: {
    accounts: ReportAccountLine[];
    totalCogsMinor: MinorUnitAmount;
  };
  grossProfitMinor: MinorUnitAmount;
  operatingExpenses: {
    accounts: ReportAccountLine[];
    totalExpensesMinor: MinorUnitAmount;
  };
  netOperatingIncomeMinor: MinorUnitAmount;
  otherIncome: {
    accounts: ReportAccountLine[];
    totalOtherIncomeMinor: MinorUnitAmount;
  };
  otherExpenses: {
    accounts: ReportAccountLine[];
    totalOtherExpensesMinor: MinorUnitAmount;
  };
  netProfitMinor: MinorUnitAmount;
}

// 2. Balance Sheet Statement
export interface BalanceSheetStatement {
  businessId: string;
  currency: CurrencyCode;
  asOfDate: string;
  timezone: string;
  generatedAt: string;
  assets: {
    currentAssets: ReportAccountLine[];
    nonCurrentAssets: ReportAccountLine[];
    totalAssetsMinor: MinorUnitAmount;
  };
  liabilities: {
    currentLiabilities: ReportAccountLine[];
    nonCurrentLiabilities: ReportAccountLine[];
    totalLiabilitiesMinor: MinorUnitAmount;
  };
  equity: {
    contributedCapital: ReportAccountLine[];
    openingBalanceEquity: ReportAccountLine[];
    drawings: ReportAccountLine[];
    retainedEarnings: ReportAccountLine[];
    currentPeriodEarningsMinor: MinorUnitAmount; // dynamically calculated P&L unclosed earnings
    totalEquityMinor: MinorUnitAmount;
  };
  totalLiabilitiesAndEquityMinor: MinorUnitAmount;
  isBalanced: boolean;
  discrepancyMinor: MinorUnitAmount;
}

// 3. Cash Movement Report
export interface CashMovementCategory {
  category: string;
  amountMinor: MinorUnitAmount;
  transactionCount: number;
}

export interface CashMovementReport {
  businessId: string;
  currency: CurrencyCode;
  period: {
    preset?: ReportPeriodPreset;
    startDate: string;
    endDate: string;
    timezone: string;
  };
  generatedAt: string;
  openingCashMinor: MinorUnitAmount;
  inflows: {
    totalInflowMinor: MinorUnitAmount;
    categories: CashMovementCategory[];
  };
  outflows: {
    totalOutflowMinor: MinorUnitAmount;
    categories: CashMovementCategory[];
  };
  netCashMovementMinor: MinorUnitAmount;
  closingCashMinor: MinorUnitAmount;
  reconciliation: {
    glCashBalanceMinor: MinorUnitAmount;
    isReconciled: boolean;
    differenceMinor: MinorUnitAmount;
  };
}

// 4. General Ledger Report
export interface GeneralLedgerEntry {
  postingTimestamp: string;
  transactionDate: string;
  journalId: string;
  entryNumber: number;
  sourceType: string;
  sourceReference: string;
  description: string;
  accountCode: string;
  accountName: string;
  debitMinor: MinorUnitAmount;
  creditMinor: MinorUnitAmount;
  runningBalanceMinor: MinorUnitAmount;
  contactId?: string | null;
  contactName?: string | null;
}

export interface GeneralLedgerReport {
  businessId: string;
  currency: CurrencyCode;
  account: {
    accountId: string;
    accountCode: string;
    accountName: string;
    accountType: AccountType;
    normalBalance: NormalBalanceSide;
  };
  period: {
    startDate: string;
    endDate: string;
    timezone: string;
  };
  openingBalanceMinor: MinorUnitAmount;
  closingBalanceMinor: MinorUnitAmount;
  totalDebitsMinor: MinorUnitAmount;
  totalCreditsMinor: MinorUnitAmount;
  entries: GeneralLedgerEntry[];
  totalCount: number;
}

// 5. Receivables Aging & Report
export interface AgingBucketItem {
  currentMinor: MinorUnitAmount;
  days1To30Minor: MinorUnitAmount;
  days31To60Minor: MinorUnitAmount;
  days61To90Minor: MinorUnitAmount;
  days90PlusMinor: MinorUnitAmount;
  unclassifiedMinor: MinorUnitAmount;
  totalDueMinor: MinorUnitAmount;
}

export interface CustomerOutstandingItem {
  contactId: string;
  displayName: string;
  phone?: string | null;
  receivableDueMinor: MinorUnitAmount;
  aging: AgingBucketItem;
  oldestInvoiceDate?: string | null;
  lastPaymentDate?: string | null;
}

export interface CustomerReceivablesReport {
  businessId: string;
  currency: CurrencyCode;
  asOfDate: string;
  generatedAt: string;
  totalReceivableMinor: MinorUnitAmount;
  glAccountsReceivableMinor: MinorUnitAmount;
  isReconciled: boolean;
  reconciliationDifferenceMinor: MinorUnitAmount;
  summaryAging: AgingBucketItem;
  customers: CustomerOutstandingItem[];
  totalCustomersWithDue: number;
}

// 6. Payables Aging & Report
export interface SupplierOutstandingItem {
  contactId: string;
  displayName: string;
  phone?: string | null;
  payableDueMinor: MinorUnitAmount;
  aging: AgingBucketItem;
  oldestBillDate?: string | null;
  lastPaymentDate?: string | null;
}

export interface SupplierPayablesReport {
  businessId: string;
  currency: CurrencyCode;
  asOfDate: string;
  generatedAt: string;
  totalPayableMinor: MinorUnitAmount;
  glAccountsPayableMinor: MinorUnitAmount;
  isReconciled: boolean;
  reconciliationDifferenceMinor: MinorUnitAmount;
  summaryAging: AgingBucketItem;
  suppliers: SupplierOutstandingItem[];
  totalSuppliersWithDue: number;
}

// 7. Sales Analytics
export interface SalesAnalyticsReport {
  businessId: string;
  currency: CurrencyCode;
  period: {
    preset?: ReportPeriodPreset;
    startDate: string;
    endDate: string;
    timezone: string;
  };
  generatedAt: string;
  summary: {
    totalRevenueMinor: MinorUnitAmount;
    salesCount: number;
    cashSalesMinor: MinorUnitAmount;
    creditSalesMinor: MinorUnitAmount;
    partiallyPaidSalesMinor: MinorUnitAmount;
    averageInvoiceValueMinor: MinorUnitAmount;
    totalDiscountMinor: MinorUnitAmount;
    totalCogsMinor: MinorUnitAmount;
    grossProfitMinor: MinorUnitAmount;
  };
  salesByDate: Array<{
    date: string;
    revenueMinor: MinorUnitAmount;
    salesCount: number;
  }>;
  salesByProduct: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantitySold: number;
    revenueMinor: MinorUnitAmount;
    cogsMinor: MinorUnitAmount;
    grossProfitMinor: MinorUnitAmount;
  }>;
  salesByCustomer: Array<{
    customerId?: string;
    customerName: string;
    salesCount: number;
    revenueMinor: MinorUnitAmount;
  }>;
  salesByCashier: Array<{
    cashierId?: string;
    cashierName: string;
    salesCount: number;
    revenueMinor: MinorUnitAmount;
  }>;
  salesByPaymentStatus: {
    paidMinor: MinorUnitAmount;
    partiallyPaidMinor: MinorUnitAmount;
    unpaidMinor: MinorUnitAmount;
  };
}

// 8. Purchase Analytics
export interface PurchaseAnalyticsReport {
  businessId: string;
  currency: CurrencyCode;
  period: {
    preset?: ReportPeriodPreset;
    startDate: string;
    endDate: string;
    timezone: string;
  };
  generatedAt: string;
  summary: {
    totalPurchasesMinor: MinorUnitAmount;
    purchaseCount: number;
    inventoryPurchasesMinor: MinorUnitAmount;
    expensePurchasesMinor: MinorUnitAmount;
    cashPurchasesMinor: MinorUnitAmount;
    creditPurchasesMinor: MinorUnitAmount;
    averageBillValueMinor: MinorUnitAmount;
    supplierOutstandingMinor: MinorUnitAmount;
  };
  purchasesByDate: Array<{
    date: string;
    totalPurchasesMinor: MinorUnitAmount;
    purchaseCount: number;
  }>;
  purchasesBySupplier: Array<{
    supplierId?: string;
    supplierName: string;
    purchaseCount: number;
    totalPurchasesMinor: MinorUnitAmount;
  }>;
  purchasesByProduct: Array<{
    productId: string;
    productName: string;
    quantityPurchased: number;
    totalCostMinor: MinorUnitAmount;
  }>;
}

// 9. Inventory Analytics
export interface InventoryAnalyticsReport {
  businessId: string;
  currency: CurrencyCode;
  asOfDate: string;
  generatedAt: string;
  summary: {
    totalActiveProducts: number;
    totalPhysicalItems: number;
    totalStockQuantity: number;
    inventoryValuationMinor: MinorUnitAmount;
    glInventoryAccountMinor: MinorUnitAmount;
    isReconciled: boolean;
    reconciliationDifferenceMinor: MinorUnitAmount;
    lowStockCount: number;
    outOfStockCount: number;
  };
  lowStockItems: Array<{
    productId: string;
    productName: string;
    sku: string;
    availableStock: number;
    minStockAlert: number;
    unit: string;
    valuationMinor: MinorUnitAmount;
  }>;
  stockValuationByProduct: Array<{
    productId: string;
    productName: string;
    sku: string;
    stockQuantity: number;
    averageCostMinor: MinorUnitAmount;
    totalValuationMinor: MinorUnitAmount;
  }>;
}

// 10. Owner Dashboard Aggregation
export interface OwnerDashboardSummary {
  businessId: string;
  businessName: string;
  currency: CurrencyCode;
  period: {
    preset?: ReportPeriodPreset;
    startDate: string;
    endDate: string;
    timezone: string;
  };
  generatedAt: string;
  metrics: {
    totalRevenueMinor: MinorUnitAmount;
    totalExpensesMinor: MinorUnitAmount;
    grossProfitMinor: MinorUnitAmount;
    netProfitMinor: MinorUnitAmount;
    cashBalanceMinor: MinorUnitAmount;
    receivablesDueMinor: MinorUnitAmount;
    payablesDueMinor: MinorUnitAmount;
    inventoryValuationMinor: MinorUnitAmount;
    todaySalesMinor: MinorUnitAmount;
    todaySalesCount: number;
  };
  salesTrend: Array<{
    date: string;
    revenueMinor: MinorUnitAmount;
    salesCount: number;
  }>;
  topProducts: Array<{
    productId: string;
    productName: string;
    quantitySold: number;
    revenueMinor: MinorUnitAmount;
  }>;
  lowStockAlerts: Array<{
    productId: string;
    productName: string;
    availableStock: number;
    unit: string;
  }>;
}

// 11. Report Reconciliation Check
export interface ReconciliationCheckItem {
  checkName: string;
  description: string;
  sourceA: { name: string; amountMinor: MinorUnitAmount };
  sourceB: { name: string; amountMinor: MinorUnitAmount };
  differenceMinor: MinorUnitAmount;
  isMatched: boolean;
  notes?: string;
}

export interface ReportReconciliationResult {
  businessId: string;
  asOfDate: string;
  generatedAt: string;
  overallStatus: 'BALANCED' | 'DISCREPANCY_DETECTED';
  checks: ReconciliationCheckItem[];
}
