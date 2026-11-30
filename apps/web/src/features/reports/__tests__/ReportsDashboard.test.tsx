import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ReportsDashboard } from '../components/ReportsDashboard';
import { reportsApiService } from '../services/reportsApiService';
import { CurrencyCode, AccountType } from '@techytally/contracts';

vi.mock('../services/reportsApiService', () => ({
  reportsApiService: {
    getDashboard: vi.fn(),
    getProfitLoss: vi.fn(),
    getBalanceSheet: vi.fn(),
    getCashFlow: vi.fn(),
    getTrialBalance: vi.fn(),
    getGeneralLedger: vi.fn(),
    getReceivables: vi.fn(),
    getPayables: vi.fn(),
    getSalesAnalytics: vi.fn(),
    getPurchaseAnalytics: vi.fn(),
    getInventoryAnalytics: vi.fn(),
    getReconciliation: vi.fn(),
    buildQueryString: vi.fn((params) => {
      const q = new URLSearchParams();
      if (params.preset) q.set('preset', params.preset);
      const s = q.toString();
      return s ? `?${s}` : '';
    }),
    downloadCsv: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('ReportsDashboard Component Tests', () => {
  const mockDashboardData: any = {
    businessId: 'biz_123',
    businessName: 'Techy Business',
    currency: CurrencyCode.BDT,
    period: {
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      timezone: 'Asia/Dhaka',
    },
    generatedAt: '2026-11-08T12:00:00.000Z',
    metrics: {
      totalRevenueMinor: 5000000, // ৳50,000.00
      totalExpensesMinor: 500000, // ৳5,000.00
      grossProfitMinor: 2000000, // ৳20,000.00
      netProfitMinor: 1500000, // ৳15,000.00
      cashBalanceMinor: 1200000, // ৳12,000.00
      receivablesDueMinor: 800000, // ৳8,000.00
      payablesDueMinor: 400000, // ৳4,000.00
      inventoryValuationMinor: 2500000, // ৳25,000.00
      todaySalesMinor: 1200000, // ৳12,000.00
      todaySalesCount: 15,
    },
    salesTrend: [{ date: '2026-11-08', revenueMinor: 1200000, salesCount: 15 }],
    topProducts: [{ productId: 'p1', productName: 'Miniket Rice', quantitySold: 10, revenueMinor: 1000000 }],
    lowStockAlerts: [{ productId: 'p1', productName: 'Miniket Rice', availableStock: 2, unit: 'BAG' }],
  };

  const mockReconciliationData: any = {
    businessId: 'biz_123',
    asOfDate: '2026-11-08T12:00:00.000Z',
    generatedAt: '2026-11-08T12:00:00.000Z',
    overallStatus: 'BALANCED',
    checks: [
      { checkName: 'TRIAL_BALANCE_EQUALITY', description: 'Total Debits equal Total Credits', sourceA: { name: 'Debits', amountMinor: 2000000 }, sourceB: { name: 'Credits', amountMinor: 2000000 }, differenceMinor: 0, isMatched: true },
      { checkName: 'BALANCE_SHEET_EQUATION', description: 'Assets equal Liabilities + Equity', sourceA: { name: 'Assets', amountMinor: 4500000 }, sourceB: { name: 'Liab+Equity', amountMinor: 4500000 }, differenceMinor: 0, isMatched: true },
      { checkName: 'CASHBOX_VS_GL_1000', description: 'Cashbox balance equals GL Account 1000', sourceA: { name: 'Cashbox', amountMinor: 1200000 }, sourceB: { name: 'GL 1000', amountMinor: 1200000 }, differenceMinor: 0, isMatched: true },
      { checkName: 'ACCOUNTS_RECEIVABLE_VS_GL_1100', description: 'Customer khata equals GL 1100', sourceA: { name: 'Customer Khata', amountMinor: 800000 }, sourceB: { name: 'GL 1100', amountMinor: 800000 }, differenceMinor: 0, isMatched: true },
      { checkName: 'ACCOUNTS_PAYABLE_VS_GL_2000', description: 'Supplier khata equals GL 2000', sourceA: { name: 'Supplier Khata', amountMinor: 700000 }, sourceB: { name: 'GL 2000', amountMinor: 700000 }, differenceMinor: 0, isMatched: true },
      { checkName: 'INVENTORY_VALUATION_VS_GL_1200', description: 'Inventory on-hand equals GL 1200', sourceA: { name: 'Stock Valuation', amountMinor: 2500000 }, sourceB: { name: 'GL 1200', amountMinor: 2500000 }, differenceMinor: 0, isMatched: true },
      { checkName: 'POS_REVENUE_VS_SALES_INVOICES', description: 'POS totals match Sales invoices', sourceA: { name: 'POS Total', amountMinor: 1200000 }, sourceB: { name: 'Sales Invoices', amountMinor: 1200000 }, differenceMinor: 0, isMatched: true },
    ],
  };

  const mockProfitLossData: any = {
    businessId: 'biz_123',
    currency: CurrencyCode.BDT,
    period: {
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-30T23:59:59.999Z',
      timezone: 'Asia/Dhaka',
    },
    generatedAt: '2026-11-08T12:00:00.000Z',
    revenue: {
      accounts: [{ accountId: 'a1', accountCode: '4000', accountName: 'বিক্রয় আয় (Sales Revenue)', accountType: AccountType.INCOME, amountMinor: 5000000, formattedAmount: '৳50,000.00' }],
      totalRevenueMinor: 5000000,
    },
    costOfGoodsSold: {
      accounts: [{ accountId: 'a2', accountCode: '5000', accountName: 'বিক্রিত পণ্যের ব্যয় (COGS)', accountType: AccountType.EXPENSE, amountMinor: 3000000, formattedAmount: '৳30,000.00' }],
      totalCogsMinor: 3000000,
    },
    grossProfitMinor: 2000000,
    operatingExpenses: {
      accounts: [{ accountId: 'a3', accountCode: '6000', accountName: 'দোকান ভাড়া (Rent Expense)', accountType: AccountType.EXPENSE, amountMinor: 500000, formattedAmount: '৳5,000.00' }],
      totalExpensesMinor: 500000,
    },
    netOperatingIncomeMinor: 1500000,
    otherIncome: { accounts: [], totalOtherIncomeMinor: 0 },
    otherExpenses: { accounts: [], totalOtherExpensesMinor: 0 },
    netProfitMinor: 1500000,
  };

  const mockBalanceSheetData: any = {
    businessId: 'biz_123',
    currency: CurrencyCode.BDT,
    asOfDate: '2026-11-08T12:00:00.000Z',
    timezone: 'Asia/Dhaka',
    generatedAt: '2026-11-08T12:00:00.000Z',
    assets: {
      currentAssets: [
        { accountId: 'a1', accountCode: '1000', accountName: 'হাতে নগদ (Cash in Hand)', accountType: AccountType.ASSET, amountMinor: 1200000, formattedAmount: '৳12,000.00' },
        { accountId: 'a2', accountCode: '1100', accountName: 'গ্রাহকদের বকেয়া (Accounts Receivable)', accountType: AccountType.ASSET, amountMinor: 800000, formattedAmount: '৳8,000.00' },
        { accountId: 'a3', accountCode: '1200', accountName: 'মজুত পণ্য (Inventory)', accountType: AccountType.ASSET, amountMinor: 2500000, formattedAmount: '৳25,000.00' },
      ],
      nonCurrentAssets: [],
      totalAssetsMinor: 4500000,
    },
    liabilities: {
      currentLiabilities: [{ accountId: 'a4', accountCode: '2000', accountName: 'মহাজন দেনা (Accounts Payable)', accountType: AccountType.LIABILITY, amountMinor: 700000, formattedAmount: '৳7,000.00' }],
      nonCurrentLiabilities: [],
      totalLiabilitiesMinor: 700000,
    },
    equity: {
      contributedCapital: [{ accountId: 'a5', accountCode: '3000', accountName: 'মালিকের মূলধন (Owner Equity)', accountType: AccountType.EQUITY, amountMinor: 2300000, formattedAmount: '৳23,000.00' }],
      openingBalanceEquity: [],
      drawings: [],
      retainedEarnings: [],
      currentPeriodEarningsMinor: 1500000,
      totalEquityMinor: 3800000,
    },
    totalLiabilitiesAndEquityMinor: 4500000,
    isBalanced: true,
    discrepancyMinor: 0,
  };

  const mockCashFlowData: any = {
    businessId: 'biz_123',
    currency: CurrencyCode.BDT,
    period: {
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-30T23:59:59.999Z',
      timezone: 'Asia/Dhaka',
    },
    generatedAt: '2026-11-08T12:00:00.000Z',
    openingCashMinor: 500000,
    inflows: {
      categories: [{ category: 'SALES_CASH', amountMinor: 3500000, transactionCount: 10 }],
      totalInflowMinor: 3500000,
    },
    outflows: {
      categories: [{ category: 'EXPENSE_PAYMENT', amountMinor: 2800000, transactionCount: 5 }],
      totalOutflowMinor: 2800000,
    },
    netCashMovementMinor: 700000,
    closingCashMinor: 1200000,
    reconciliation: {
      glCashBalanceMinor: 1200000,
      isReconciled: true,
      differenceMinor: 0,
    },
  };

  const mockTrialBalanceData: any = {
    businessId: 'biz_123',
    asOfDate: '2026-11-08T12:00:00.000Z',
    currency: CurrencyCode.BDT,
    entries: [
      { accountId: 'a1', accountCode: '1000', accountName: 'Cash', accountType: AccountType.ASSET, debitBalance: 1200000, creditBalance: 0 },
      { accountId: 'a2', accountCode: '1100', accountName: 'Accounts Receivable', accountType: AccountType.ASSET, debitBalance: 800000, creditBalance: 0 },
      { accountId: 'a3', accountCode: '2000', accountName: 'Accounts Payable', accountType: AccountType.LIABILITY, debitBalance: 0, creditBalance: 700000 },
      { accountId: 'a4', accountCode: '3000', accountName: 'Owner Equity', accountType: AccountType.EQUITY, debitBalance: 0, creditBalance: 1300000 },
    ],
    totalDebit: 2000000,
    totalCredit: 2000000,
    isBalanced: true,
  };

  const mockReceivablesData: any = {
    businessId: 'biz_123',
    currency: CurrencyCode.BDT,
    asOfDate: '2026-11-08T12:00:00.000Z',
    generatedAt: '2026-11-08T12:00:00.000Z',
    totalReceivableMinor: 800000,
    glAccountsReceivableMinor: 800000,
    isReconciled: true,
    reconciliationDifferenceMinor: 0,
    summaryAging: {
      currentMinor: 500000,
      days1To30Minor: 200000,
      days31To60Minor: 100000,
      days61To90Minor: 0,
      days90PlusMinor: 0,
      unclassifiedMinor: 0,
      totalDueMinor: 800000,
    },
    customers: [
      { contactId: 'c1', displayName: 'Karim Store', phone: '01711111111', receivableDueMinor: 500000, aging: { currentMinor: 500000, days1To30Minor: 0, days31To60Minor: 0, days61To90Minor: 0, days90PlusMinor: 0, unclassifiedMinor: 0, totalDueMinor: 500000 } },
      { contactId: 'c2', displayName: 'Rahim Traders', phone: '01822222222', receivableDueMinor: 300000, aging: { currentMinor: 0, days1To30Minor: 200000, days31To60Minor: 100000, days61To90Minor: 0, days90PlusMinor: 0, unclassifiedMinor: 0, totalDueMinor: 300000 } },
    ],
    totalCustomersWithDue: 2,
  };

  const mockPayablesData: any = {
    businessId: 'biz_123',
    currency: CurrencyCode.BDT,
    asOfDate: '2026-11-08T12:00:00.000Z',
    generatedAt: '2026-11-08T12:00:00.000Z',
    totalPayableMinor: 700000,
    glAccountsPayableMinor: 700000,
    isReconciled: true,
    reconciliationDifferenceMinor: 0,
    summaryAging: {
      currentMinor: 700000,
      days1To30Minor: 0,
      days31To60Minor: 0,
      days61To90Minor: 0,
      days90PlusMinor: 0,
      unclassifiedMinor: 0,
      totalDueMinor: 700000,
    },
    suppliers: [
      { contactId: 's1', displayName: 'Bashundhara Foods', phone: '01933333333', payableDueMinor: 700000, aging: { currentMinor: 700000, days1To30Minor: 0, days31To60Minor: 0, days61To90Minor: 0, days90PlusMinor: 0, unclassifiedMinor: 0, totalDueMinor: 700000 } },
    ],
    totalSuppliersWithDue: 1,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(reportsApiService.getDashboard).mockResolvedValue({ success: true, data: mockDashboardData });
    vi.mocked(reportsApiService.getReconciliation).mockResolvedValue({ success: true, data: mockReconciliationData });
    vi.mocked(reportsApiService.getProfitLoss).mockResolvedValue({ success: true, data: mockProfitLossData });
    vi.mocked(reportsApiService.getBalanceSheet).mockResolvedValue({ success: true, data: mockBalanceSheetData });
    vi.mocked(reportsApiService.getCashFlow).mockResolvedValue({ success: true, data: mockCashFlowData });
    vi.mocked(reportsApiService.getTrialBalance).mockResolvedValue({ success: true, data: mockTrialBalanceData });
    vi.mocked(reportsApiService.getReceivables).mockResolvedValue({ success: true, data: mockReceivablesData });
    vi.mocked(reportsApiService.getPayables).mockResolvedValue({ success: true, data: mockPayablesData });
  });

  it('renders executive dashboard with 12 KPI cards and reconciliation status', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByTestId('reports-dashboard')).toBeInTheDocument();
    });

    // Check header
    expect(screen.getByText('ব্যবসার আর্থিক রিপোর্ট ও বিশ্লেষণ')).toBeInTheDocument();

    // Check 7-check reconciliation banner
    expect(screen.getByTestId('reconciliation-banner')).toBeInTheDocument();
    expect(screen.getByText('৭টি আর্থিক হিসাব নিরীক্ষা সফল (সম্পূর্ণ সংগতিপূর্ণ)')).toBeInTheDocument();

    // Check KPI cards
    expect(screen.getByText('মোট রাজস্ব / বিক্রি')).toBeInTheDocument();
    expect(screen.getByText('বিক্রিত পণ্যের ব্যয় (COGS)')).toBeInTheDocument();
    expect(screen.getByText('মোট লাভ (Gross Profit)')).toBeInTheDocument();
    expect(screen.getByText('পরিচালন ব্যয় (Expenses)')).toBeInTheDocument();
    expect(screen.getByText('নিট মুনাফা (Net Profit)')).toBeInTheDocument();
    expect(screen.getByText('হাতে নগদ টাকা (Cash)')).toBeInTheDocument();
    expect(screen.getByText('গ্রাহকদের কাছে পাওনা (Due)')).toBeInTheDocument();
    expect(screen.getByText('মহাজন/সাপ্লায়ার দেনা')).toBeInTheDocument();
    expect(screen.getByText('মজুত পণ্যের মূল্য (Stock)')).toBeInTheDocument();
    expect(screen.getByText('ব্যবসায়ের নিট সম্পদ (Equity)')).toBeInTheDocument();
    expect(screen.getByText('আজকের বিক্রি ভলিউম')).toBeInTheDocument();
    expect(screen.getByText('কম মজুত পণ্য (Low Stock)')).toBeInTheDocument();
  });

  it('navigates to Profit & Loss tab and displays statement', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('লাভ ও ক্ষতি (P&L)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('লাভ ও ক্ষতি (P&L)'));

    await waitFor(() => {
      expect(screen.getByText(/লাভ ও ক্ষতি হিসাব বিবরণী/)).toBeInTheDocument();
    });

    expect(screen.getByText('১. রাজস্ব ও আয় (Revenue)')).toBeInTheDocument();
    expect(screen.getByText('২. বিক্রিত পণ্যের প্রত্যক্ষ ব্যয় (Cost of Goods Sold)')).toBeInTheDocument();
    expect(screen.getByText('৩. পরিচালন ও অন্যান্য খরচ (Operating Expenses)')).toBeInTheDocument();
    expect(screen.getByText(/চূড়ান্ত নিট মুনাফা/)).toBeInTheDocument();
  });

  it('navigates to Balance Sheet tab and verifies balance equation equality', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('ব্যালেন্স শিট')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('ব্যালেন্স শিট'));

    await waitFor(() => {
      expect(screen.getByText(/ব্যালেন্স শিট \/ উদ্বৃত্তপত্র/)).toBeInTheDocument();
    });

    expect(screen.getByText('১. মোট সম্পদ (Assets)')).toBeInTheDocument();
    expect(screen.getByText('২. মোট দায় (Liabilities)')).toBeInTheDocument();
    expect(screen.getByText('৩. মালিকানা স্বত্ব ও মূলধন (Equity)')).toBeInTheDocument();
    expect(screen.getByText(/আর্থিক সমীকরণ সঠিক/)).toBeInTheDocument();
  });

  it('navigates to Cash Flow tab and verifies opening/ending cash balances', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('নগদ প্রবাহ')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('নগদ প্রবাহ'));

    await waitFor(() => {
      expect(screen.getByText(/নগদ প্রবাহ বিবরণী/)).toBeInTheDocument();
    });

    expect(screen.getByText('শুরুর প্রারম্ভিক নগদ (Opening Cash Balance)')).toBeInTheDocument();
    expect(screen.getByText('নগদ অন্তর্প্রবাহ (Inflows)')).toBeInTheDocument();
    expect(screen.getByText('নগদ বহিঃপ্রবাহ (Outflows)')).toBeInTheDocument();
    expect(screen.getByText(/সমাপনী নগদ ব্যালেন্স/)).toBeInTheDocument();
  });

  it('navigates to Due Aging tab and displays customer and supplier breakdown', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('বকেয়া ও দেনা বিশ্লেষণ')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('বকেয়া ও দেনা বিশ্লেষণ'));

    await waitFor(() => {
      expect(screen.getByText(/গ্রাহকদের বকেয়া বিশ্লেষণ/)).toBeInTheDocument();
    });

    expect(screen.getByText('Karim Store')).toBeInTheDocument();
    expect(screen.getByText('Rahim Traders')).toBeInTheDocument();
    expect(screen.getByText(/মহাজন\/সাপ্লায়ার দেনা বিশ্লেষণ/)).toBeInTheDocument();
    expect(screen.getByText('Bashundhara Foods')).toBeInTheDocument();
  });

  it('navigates to Trial Balance tab and verifies debits match credits', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('রেওয়ামিল / ট্রায়াল ব্যালেন্স')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('রেওয়ামিল / ট্রায়াল ব্যালেন্স'));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Trial Balance/ })).toBeInTheDocument();
    });

    expect(screen.getByText('সর্বমোট (Grand Total)')).toBeInTheDocument();
    expect(screen.getByText(/ডেবিট ও ক্রেডিট সমান/)).toBeInTheDocument();
    expect(screen.getByText('PASSED')).toBeInTheDocument();
  });

  it('navigates to Audit & Integrity tab and renders all 7 checks', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('হিসাব নিরীক্ষা (৭-চেক)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('হিসাব নিরীক্ষা (৭-চেক)'));

    await waitFor(() => {
      expect(screen.getByText(/৭টি স্বয়ংক্রিয় আর্থিক অডিট/)).toBeInTheDocument();
    });

    expect(screen.getByText(/TRIAL_BALANCE_EQUALITY/)).toBeInTheDocument();
    expect(screen.getByText(/BALANCE_SHEET_EQUATION/)).toBeInTheDocument();
    expect(screen.getByText(/CASHBOX_VS_GL_1000/)).toBeInTheDocument();
    expect(screen.getByText(/ACCOUNTS_RECEIVABLE_VS_GL_1100/)).toBeInTheDocument();
    expect(screen.getByText(/ACCOUNTS_PAYABLE_VS_GL_2000/)).toBeInTheDocument();
    expect(screen.getByText(/INVENTORY_VALUATION_VS_GL_1200/)).toBeInTheDocument();
    expect(screen.getByText(/POS_REVENUE_VS_SALES_INVOICES/)).toBeInTheDocument();
  });

  it('handles period preset button clicks', async () => {
    render(<ReportsDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('এই সপ্তাহ')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('এই সপ্তাহ'));

    await waitFor(() => {
      expect(reportsApiService.getReconciliation).toHaveBeenCalledWith('biz_123', expect.objectContaining({ preset: 'THIS_WEEK' }));
    });
  });
});
