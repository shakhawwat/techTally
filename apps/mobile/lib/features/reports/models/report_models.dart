// Data models for Financial Reporting and Business Analytics
// All monetary values represent integer minor units (poisha).

class ReportAccountLine {
  final String accountId;
  final String accountCode;
  final String accountName;
  final String accountType;
  final int amountMinor;
  final String formattedAmount;

  ReportAccountLine({
    required this.accountId,
    required this.accountCode,
    required this.accountName,
    required this.accountType,
    required this.amountMinor,
    required this.formattedAmount,
  });

  factory ReportAccountLine.fromJson(Map<String, dynamic> json) {
    return ReportAccountLine(
      accountId: json['accountId']?.toString() ?? '',
      accountCode: json['accountCode']?.toString() ?? '',
      accountName: json['accountName']?.toString() ?? '',
      accountType: json['accountType']?.toString() ?? '',
      amountMinor: (json['amountMinor'] as num?)?.toInt() ?? 0,
      formattedAmount: json['formattedAmount']?.toString() ?? '',
    );
  }
}

class OwnerExecutiveMetrics {
  final int totalRevenueMinor;
  final int totalExpensesMinor;
  final int grossProfitMinor;
  final int netProfitMinor;
  final int cashBalanceMinor;
  final int receivablesDueMinor;
  final int payablesDueMinor;
  final int inventoryValuationMinor;
  final int todaySalesMinor;
  final int todaySalesCount;

  OwnerExecutiveMetrics({
    required this.totalRevenueMinor,
    required this.totalExpensesMinor,
    required this.grossProfitMinor,
    required this.netProfitMinor,
    required this.cashBalanceMinor,
    required this.receivablesDueMinor,
    required this.payablesDueMinor,
    required this.inventoryValuationMinor,
    required this.todaySalesMinor,
    required this.todaySalesCount,
  });

  int get netWorthMinor =>
      inventoryValuationMinor + cashBalanceMinor + receivablesDueMinor - payablesDueMinor;

  factory OwnerExecutiveMetrics.fromJson(Map<String, dynamic> json) {
    return OwnerExecutiveMetrics(
      totalRevenueMinor: (json['totalRevenueMinor'] as num?)?.toInt() ?? 0,
      totalExpensesMinor: (json['totalExpensesMinor'] as num?)?.toInt() ?? 0,
      grossProfitMinor: (json['grossProfitMinor'] as num?)?.toInt() ?? 0,
      netProfitMinor: (json['netProfitMinor'] as num?)?.toInt() ?? 0,
      cashBalanceMinor: (json['cashBalanceMinor'] as num?)?.toInt() ?? 0,
      receivablesDueMinor: (json['receivablesDueMinor'] as num?)?.toInt() ?? 0,
      payablesDueMinor: (json['payablesDueMinor'] as num?)?.toInt() ?? 0,
      inventoryValuationMinor: (json['inventoryValuationMinor'] as num?)?.toInt() ?? 0,
      todaySalesMinor: (json['todaySalesMinor'] as num?)?.toInt() ?? 0,
      todaySalesCount: (json['todaySalesCount'] as num?)?.toInt() ?? 0,
    );
  }
}

class OwnerDashboardSummary {
  final String businessId;
  final String businessName;
  final String currency;
  final String generatedAt;
  final OwnerExecutiveMetrics metrics;
  final List<Map<String, dynamic>> salesTrend;
  final List<Map<String, dynamic>> topProducts;
  final List<Map<String, dynamic>> lowStockAlerts;

  OwnerDashboardSummary({
    required this.businessId,
    required this.businessName,
    required this.currency,
    required this.generatedAt,
    required this.metrics,
    required this.salesTrend,
    required this.topProducts,
    required this.lowStockAlerts,
  });

  factory OwnerDashboardSummary.fromJson(Map<String, dynamic> json) {
    return OwnerDashboardSummary(
      businessId: json['businessId']?.toString() ?? '',
      businessName: json['businessName']?.toString() ?? '',
      currency: json['currency']?.toString() ?? 'BDT',
      generatedAt: json['generatedAt']?.toString() ?? '',
      metrics: OwnerExecutiveMetrics.fromJson(json['metrics'] as Map<String, dynamic>? ?? {}),
      salesTrend: (json['salesTrend'] as List<dynamic>?)?.map((e) => e as Map<String, dynamic>).toList() ?? [],
      topProducts: (json['topProducts'] as List<dynamic>?)?.map((e) => e as Map<String, dynamic>).toList() ?? [],
      lowStockAlerts: (json['lowStockAlerts'] as List<dynamic>?)?.map((e) => e as Map<String, dynamic>).toList() ?? [],
    );
  }
}

class ProfitLossStatement {
  final String businessId;
  final String currency;
  final String generatedAt;
  final List<ReportAccountLine> revenueAccounts;
  final int totalRevenueMinor;
  final List<ReportAccountLine> cogsAccounts;
  final int totalCogsMinor;
  final int grossProfitMinor;
  final List<ReportAccountLine> expenseAccounts;
  final int totalExpensesMinor;
  final int netOperatingIncomeMinor;
  final int netProfitMinor;

  ProfitLossStatement({
    required this.businessId,
    required this.currency,
    required this.generatedAt,
    required this.revenueAccounts,
    required this.totalRevenueMinor,
    required this.cogsAccounts,
    required this.totalCogsMinor,
    required this.grossProfitMinor,
    required this.expenseAccounts,
    required this.totalExpensesMinor,
    required this.netOperatingIncomeMinor,
    required this.netProfitMinor,
  });

  factory ProfitLossStatement.fromJson(Map<String, dynamic> json) {
    final rev = json['revenue'] as Map<String, dynamic>? ?? {};
    final cogs = json['costOfGoodsSold'] as Map<String, dynamic>? ?? {};
    final exp = json['operatingExpenses'] as Map<String, dynamic>? ?? {};

    return ProfitLossStatement(
      businessId: json['businessId']?.toString() ?? '',
      currency: json['currency']?.toString() ?? 'BDT',
      generatedAt: json['generatedAt']?.toString() ?? '',
      revenueAccounts: (rev['accounts'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalRevenueMinor: (rev['totalRevenueMinor'] as num?)?.toInt() ?? 0,
      cogsAccounts: (cogs['accounts'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalCogsMinor: (cogs['totalCogsMinor'] as num?)?.toInt() ?? 0,
      grossProfitMinor: (json['grossProfitMinor'] as num?)?.toInt() ?? 0,
      expenseAccounts: (exp['accounts'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalExpensesMinor: (exp['totalExpensesMinor'] as num?)?.toInt() ?? 0,
      netOperatingIncomeMinor: (json['netOperatingIncomeMinor'] as num?)?.toInt() ?? 0,
      netProfitMinor: (json['netProfitMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class BalanceSheetStatement {
  final String businessId;
  final String asOfDate;
  final String currency;
  final List<ReportAccountLine> currentAssets;
  final List<ReportAccountLine> nonCurrentAssets;
  final int totalAssetsMinor;
  final List<ReportAccountLine> currentLiabilities;
  final List<ReportAccountLine> nonCurrentLiabilities;
  final int totalLiabilitiesMinor;
  final List<ReportAccountLine> equityAccounts;
  final int currentPeriodEarningsMinor;
  final int totalEquityMinor;
  final int totalLiabilitiesAndEquityMinor;
  final bool isBalanced;
  final int discrepancyMinor;

  BalanceSheetStatement({
    required this.businessId,
    required this.asOfDate,
    required this.currency,
    required this.currentAssets,
    required this.nonCurrentAssets,
    required this.totalAssetsMinor,
    required this.currentLiabilities,
    required this.nonCurrentLiabilities,
    required this.totalLiabilitiesMinor,
    required this.equityAccounts,
    required this.currentPeriodEarningsMinor,
    required this.totalEquityMinor,
    required this.totalLiabilitiesAndEquityMinor,
    required this.isBalanced,
    required this.discrepancyMinor,
  });

  factory BalanceSheetStatement.fromJson(Map<String, dynamic> json) {
    final assets = json['assets'] as Map<String, dynamic>? ?? {};
    final liab = json['liabilities'] as Map<String, dynamic>? ?? {};
    final eq = json['equity'] as Map<String, dynamic>? ?? {};

    final contributed = (eq['contributedCapital'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [];
    final retained = (eq['retainedEarnings'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [];

    return BalanceSheetStatement(
      businessId: json['businessId']?.toString() ?? '',
      asOfDate: json['asOfDate']?.toString() ?? '',
      currency: json['currency']?.toString() ?? 'BDT',
      currentAssets: (assets['currentAssets'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      nonCurrentAssets: (assets['nonCurrentAssets'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalAssetsMinor: (assets['totalAssetsMinor'] as num?)?.toInt() ?? 0,
      currentLiabilities: (liab['currentLiabilities'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      nonCurrentLiabilities: (liab['nonCurrentLiabilities'] as List<dynamic>?)?.map((e) => ReportAccountLine.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalLiabilitiesMinor: (liab['totalLiabilitiesMinor'] as num?)?.toInt() ?? 0,
      equityAccounts: [...contributed, ...retained],
      currentPeriodEarningsMinor: (eq['currentPeriodEarningsMinor'] as num?)?.toInt() ?? 0,
      totalEquityMinor: (eq['totalEquityMinor'] as num?)?.toInt() ?? 0,
      totalLiabilitiesAndEquityMinor: (json['totalLiabilitiesAndEquityMinor'] as num?)?.toInt() ?? 0,
      isBalanced: json['isBalanced'] as bool? ?? false,
      discrepancyMinor: (json['discrepancyMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class CashCategoryItem {
  final String category;
  final int amountMinor;
  final int transactionCount;

  CashCategoryItem({
    required this.category,
    required this.amountMinor,
    required this.transactionCount,
  });

  factory CashCategoryItem.fromJson(Map<String, dynamic> json) {
    return CashCategoryItem(
      category: json['category']?.toString() ?? '',
      amountMinor: (json['amountMinor'] as num?)?.toInt() ?? 0,
      transactionCount: (json['transactionCount'] as num?)?.toInt() ?? 0,
    );
  }
}

class CashMovementReport {
  final String businessId;
  final String generatedAt;
  final int openingCashMinor;
  final int totalInflowMinor;
  final List<CashCategoryItem> inflowCategories;
  final int totalOutflowMinor;
  final List<CashCategoryItem> outflowCategories;
  final int netCashMovementMinor;
  final int closingCashMinor;
  final bool isReconciled;
  final int glCashBalanceMinor;

  CashMovementReport({
    required this.businessId,
    required this.generatedAt,
    required this.openingCashMinor,
    required this.totalInflowMinor,
    required this.inflowCategories,
    required this.totalOutflowMinor,
    required this.outflowCategories,
    required this.netCashMovementMinor,
    required this.closingCashMinor,
    required this.isReconciled,
    required this.glCashBalanceMinor,
  });

  factory CashMovementReport.fromJson(Map<String, dynamic> json) {
    final inf = json['inflows'] as Map<String, dynamic>? ?? {};
    final out = json['outflows'] as Map<String, dynamic>? ?? {};
    final recon = json['reconciliation'] as Map<String, dynamic>? ?? {};

    return CashMovementReport(
      businessId: json['businessId']?.toString() ?? '',
      generatedAt: json['generatedAt']?.toString() ?? '',
      openingCashMinor: (json['openingCashMinor'] as num?)?.toInt() ?? 0,
      totalInflowMinor: (inf['totalInflowMinor'] as num?)?.toInt() ?? 0,
      inflowCategories: (inf['categories'] as List<dynamic>?)?.map((e) => CashCategoryItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalOutflowMinor: (out['totalOutflowMinor'] as num?)?.toInt() ?? 0,
      outflowCategories: (out['categories'] as List<dynamic>?)?.map((e) => CashCategoryItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      netCashMovementMinor: (json['netCashMovementMinor'] as num?)?.toInt() ?? 0,
      closingCashMinor: (json['closingCashMinor'] as num?)?.toInt() ?? 0,
      isReconciled: recon['isReconciled'] as bool? ?? false,
      glCashBalanceMinor: (recon['glCashBalanceMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class AgingBucket {
  final int currentMinor;
  final int days1To30Minor;
  final int days31To60Minor;
  final int days61To90Minor;
  final int days90PlusMinor;
  final int totalDueMinor;

  AgingBucket({
    required this.currentMinor,
    required this.days1To30Minor,
    required this.days31To60Minor,
    required this.days61To90Minor,
    required this.days90PlusMinor,
    required this.totalDueMinor,
  });

  factory AgingBucket.fromJson(Map<String, dynamic> json) {
    return AgingBucket(
      currentMinor: (json['currentMinor'] as num?)?.toInt() ?? 0,
      days1To30Minor: (json['days1To30Minor'] as num?)?.toInt() ?? 0,
      days31To60Minor: (json['days31To60Minor'] as num?)?.toInt() ?? 0,
      days61To90Minor: (json['days61To90Minor'] as num?)?.toInt() ?? 0,
      days90PlusMinor: (json['days90PlusMinor'] as num?)?.toInt() ?? 0,
      totalDueMinor: (json['totalDueMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class CustomerDueItem {
  final String contactId;
  final String displayName;
  final String? phone;
  final int receivableDueMinor;

  CustomerDueItem({
    required this.contactId,
    required this.displayName,
    this.phone,
    required this.receivableDueMinor,
  });

  factory CustomerDueItem.fromJson(Map<String, dynamic> json) {
    return CustomerDueItem(
      contactId: json['contactId']?.toString() ?? '',
      displayName: json['displayName']?.toString() ?? '',
      phone: json['phone']?.toString(),
      receivableDueMinor: (json['receivableDueMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class CustomerReceivablesReport {
  final String businessId;
  final int totalReceivableMinor;
  final AgingBucket aging;
  final List<CustomerDueItem> customers;

  CustomerReceivablesReport({
    required this.businessId,
    required this.totalReceivableMinor,
    required this.aging,
    required this.customers,
  });

  factory CustomerReceivablesReport.fromJson(Map<String, dynamic> json) {
    return CustomerReceivablesReport(
      businessId: json['businessId']?.toString() ?? '',
      totalReceivableMinor: (json['totalReceivableMinor'] as num?)?.toInt() ?? 0,
      aging: AgingBucket.fromJson(json['summaryAging'] as Map<String, dynamic>? ?? {}),
      customers: (json['customers'] as List<dynamic>?)?.map((e) => CustomerDueItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
    );
  }
}

class SupplierDueItem {
  final String contactId;
  final String displayName;
  final String? phone;
  final int payableDueMinor;

  SupplierDueItem({
    required this.contactId,
    required this.displayName,
    this.phone,
    required this.payableDueMinor,
  });

  factory SupplierDueItem.fromJson(Map<String, dynamic> json) {
    return SupplierDueItem(
      contactId: json['contactId']?.toString() ?? '',
      displayName: json['displayName']?.toString() ?? '',
      phone: json['phone']?.toString(),
      payableDueMinor: (json['payableDueMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class SupplierPayablesReport {
  final String businessId;
  final int totalPayableMinor;
  final AgingBucket aging;
  final List<SupplierDueItem> suppliers;

  SupplierPayablesReport({
    required this.businessId,
    required this.totalPayableMinor,
    required this.aging,
    required this.suppliers,
  });

  factory SupplierPayablesReport.fromJson(Map<String, dynamic> json) {
    return SupplierPayablesReport(
      businessId: json['businessId']?.toString() ?? '',
      totalPayableMinor: (json['totalPayableMinor'] as num?)?.toInt() ?? 0,
      aging: AgingBucket.fromJson(json['summaryAging'] as Map<String, dynamic>? ?? {}),
      suppliers: (json['suppliers'] as List<dynamic>?)?.map((e) => SupplierDueItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
    );
  }
}

class TrialBalanceEntry {
  final String accountCode;
  final String accountName;
  final String accountType;
  final int debitBalance;
  final int creditBalance;

  TrialBalanceEntry({
    required this.accountCode,
    required this.accountName,
    required this.accountType,
    required this.debitBalance,
    required this.creditBalance,
  });

  factory TrialBalanceEntry.fromJson(Map<String, dynamic> json) {
    return TrialBalanceEntry(
      accountCode: json['accountCode']?.toString() ?? '',
      accountName: json['accountName']?.toString() ?? '',
      accountType: json['accountType']?.toString() ?? '',
      debitBalance: (json['debitBalance'] as num?)?.toInt() ?? 0,
      creditBalance: (json['creditBalance'] as num?)?.toInt() ?? 0,
    );
  }
}

class TrialBalancePublic {
  final String businessId;
  final String asOfDate;
  final List<TrialBalanceEntry> entries;
  final int totalDebit;
  final int totalCredit;
  final bool isBalanced;

  TrialBalancePublic({
    required this.businessId,
    required this.asOfDate,
    required this.entries,
    required this.totalDebit,
    required this.totalCredit,
    required this.isBalanced,
  });

  factory TrialBalancePublic.fromJson(Map<String, dynamic> json) {
    return TrialBalancePublic(
      businessId: json['businessId']?.toString() ?? '',
      asOfDate: json['asOfDate']?.toString() ?? '',
      entries: (json['entries'] as List<dynamic>?)?.map((e) => TrialBalanceEntry.fromJson(e as Map<String, dynamic>)).toList() ?? [],
      totalDebit: (json['totalDebit'] as num?)?.toInt() ?? 0,
      totalCredit: (json['totalCredit'] as num?)?.toInt() ?? 0,
      isBalanced: json['isBalanced'] as bool? ?? false,
    );
  }
}

class ReconciliationCheckItem {
  final String checkName;
  final String description;
  final int differenceMinor;
  final bool isMatched;

  ReconciliationCheckItem({
    required this.checkName,
    required this.description,
    required this.differenceMinor,
    required this.isMatched,
  });

  factory ReconciliationCheckItem.fromJson(Map<String, dynamic> json) {
    return ReconciliationCheckItem(
      checkName: json['checkName']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      differenceMinor: (json['differenceMinor'] as num?)?.toInt() ?? 0,
      isMatched: json['isMatched'] as bool? ?? false,
    );
  }
}

class ReportReconciliationResult {
  final String businessId;
  final String overallStatus;
  final List<ReconciliationCheckItem> checks;

  ReportReconciliationResult({
    required this.businessId,
    required this.overallStatus,
    required this.checks,
  });

  bool get isBalanced => overallStatus == 'BALANCED';

  factory ReportReconciliationResult.fromJson(Map<String, dynamic> json) {
    return ReportReconciliationResult(
      businessId: json['businessId']?.toString() ?? '',
      overallStatus: json['overallStatus']?.toString() ?? 'BALANCED',
      checks: (json['checks'] as List<dynamic>?)?.map((e) => ReconciliationCheckItem.fromJson(e as Map<String, dynamic>)).toList() ?? [],
    );
  }
}
