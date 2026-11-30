class CashboxSummaryModel {
  final String businessId;
  final String currency;
  final int currentCashBalancePoisha;
  final int todayInflowPoisha;
  final int todayOutflowPoisha;
  final int todayNetCashflowPoisha;
  final CashSessionModel? activeSession;
  final CashSessionModel? lastClosedSession;
  final String asOfTimestamp;

  CashboxSummaryModel({
    required this.businessId,
    required this.currency,
    required this.currentCashBalancePoisha,
    required this.todayInflowPoisha,
    required this.todayOutflowPoisha,
    required this.todayNetCashflowPoisha,
    this.activeSession,
    this.lastClosedSession,
    required this.asOfTimestamp,
  });

  factory CashboxSummaryModel.fromJson(Map<String, dynamic> json) {
    return CashboxSummaryModel(
      businessId: json['businessId'] ?? '',
      currency: json['currency'] ?? 'BDT',
      currentCashBalancePoisha: json['currentCashBalancePoisha'] ?? 0,
      todayInflowPoisha: json['todayInflowPoisha'] ?? 0,
      todayOutflowPoisha: json['todayOutflowPoisha'] ?? 0,
      todayNetCashflowPoisha: json['todayNetCashflowPoisha'] ?? 0,
      activeSession: json['activeSession'] != null
          ? CashSessionModel.fromJson(json['activeSession'])
          : null,
      lastClosedSession: json['lastClosedSession'] != null
          ? CashSessionModel.fromJson(json['lastClosedSession'])
          : null,
      asOfTimestamp: json['asOfTimestamp'] ?? '',
    );
  }
}

class CashSessionModel {
  final String id;
  final String businessId;
  final int sessionNumber;
  final String status;
  final String openedAt;
  final String openedByUserId;
  final int openingCountedPoisha;
  final int openingLedgerPoisha;
  final int openingVariancePoisha;
  final String? openingNotes;
  final String? closedAt;
  final String? closedByUserId;
  final int? closingCountedPoisha;
  final int? closingLedgerPoisha;
  final int? closingVariancePoisha;
  final String? closingNotes;
  final String? reconciliationNotes;

  CashSessionModel({
    required this.id,
    required this.businessId,
    required this.sessionNumber,
    required this.status,
    required this.openedAt,
    required this.openedByUserId,
    required this.openingCountedPoisha,
    required this.openingLedgerPoisha,
    required this.openingVariancePoisha,
    this.openingNotes,
    this.closedAt,
    this.closedByUserId,
    this.closingCountedPoisha,
    this.closingLedgerPoisha,
    this.closingVariancePoisha,
    this.closingNotes,
    this.reconciliationNotes,
  });

  bool get isOpen => status == 'OPEN';

  factory CashSessionModel.fromJson(Map<String, dynamic> json) {
    return CashSessionModel(
      id: json['id'] ?? '',
      businessId: json['businessId'] ?? '',
      sessionNumber: json['sessionNumber'] ?? 1,
      status: json['status'] ?? 'CLOSED',
      openedAt: json['openedAt'] ?? '',
      openedByUserId: json['openedByUserId'] ?? '',
      openingCountedPoisha: json['openingCountedPoisha'] ?? 0,
      openingLedgerPoisha: json['openingLedgerPoisha'] ?? 0,
      openingVariancePoisha: json['openingVariancePoisha'] ?? 0,
      openingNotes: json['openingNotes'],
      closedAt: json['closedAt'],
      closedByUserId: json['closedByUserId'],
      closingCountedPoisha: json['closingCountedPoisha'],
      closingLedgerPoisha: json['closingLedgerPoisha'],
      closingVariancePoisha: json['closingVariancePoisha'],
      closingNotes: json['closingNotes'],
      reconciliationNotes: json['reconciliationNotes'],
    );
  }
}

class ExpenseCategoryModel {
  final String id;
  final String businessId;
  final String name;
  final String nameBn;
  final String code;
  final bool isActive;

  ExpenseCategoryModel({
    required this.id,
    required this.businessId,
    required this.name,
    required this.nameBn,
    required this.code,
    required this.isActive,
  });

  factory ExpenseCategoryModel.fromJson(Map<String, dynamic> json) {
    return ExpenseCategoryModel(
      id: json['id'] ?? '',
      businessId: json['businessId'] ?? '',
      name: json['name'] ?? '',
      nameBn: json['nameBn'] ?? '',
      code: json['code'] ?? '',
      isActive: json['isActive'] ?? true,
    );
  }
}

class CashTransactionItemModel {
  final String id;
  final String businessId;
  final String journalEntryId;
  final String sourceType;
  final String sourceReference;
  final String transactionType;
  final String direction; // 'INFLOW' or 'OUTFLOW'
  final int amountPoisha;
  final String description;
  final String? categoryName;
  final String? categoryCode;
  final String? receiptNumber;
  final String? payeeOrPayerName;
  final String transactionDate;
  final bool isReversed;
  final int? runningBalancePoisha;

  CashTransactionItemModel({
    required this.id,
    required this.businessId,
    required this.journalEntryId,
    required this.sourceType,
    required this.sourceReference,
    required this.transactionType,
    required this.direction,
    required this.amountPoisha,
    required this.description,
    this.categoryName,
    this.categoryCode,
    this.receiptNumber,
    this.payeeOrPayerName,
    required this.transactionDate,
    required this.isReversed,
    this.runningBalancePoisha,
  });

  bool get isInflow => direction == 'INFLOW';

  factory CashTransactionItemModel.fromJson(Map<String, dynamic> json) {
    return CashTransactionItemModel(
      id: json['id'] ?? '',
      businessId: json['businessId'] ?? '',
      journalEntryId: json['journalEntryId'] ?? '',
      sourceType: json['sourceType'] ?? '',
      sourceReference: json['sourceReference'] ?? '',
      transactionType: json['transactionType'] ?? '',
      direction: json['direction'] ?? 'INFLOW',
      amountPoisha: json['amountPoisha'] ?? 0,
      description: json['description'] ?? '',
      categoryName: json['categoryName'],
      categoryCode: json['categoryCode'],
      receiptNumber: json['receiptNumber'],
      payeeOrPayerName: json['payeeOrPayerName'],
      transactionDate: json['transactionDate'] ?? '',
      isReversed: json['isReversed'] ?? false,
      runningBalancePoisha: json['runningBalancePoisha'],
    );
  }
}
