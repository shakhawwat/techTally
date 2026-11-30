class KhataDashboardSummaryModel {
  final int totalReceivableMinor;
  final int totalPayableMinor;
  final int netBalanceMinor;
  final int customerCount;
  final int supplierCount;
  final int activeContactsCount;

  KhataDashboardSummaryModel({
    required this.totalReceivableMinor,
    required this.totalPayableMinor,
    required this.netBalanceMinor,
    required this.customerCount,
    required this.supplierCount,
    required this.activeContactsCount,
  });

  factory KhataDashboardSummaryModel.fromJson(Map<String, dynamic> json) {
    return KhataDashboardSummaryModel(
      totalReceivableMinor: (json['totalReceivableMinor'] as num?)?.toInt() ?? 0,
      totalPayableMinor: (json['totalPayableMinor'] as num?)?.toInt() ?? 0,
      netBalanceMinor: (json['netBalanceMinor'] as num?)?.toInt() ?? 0,
      customerCount: (json['customerCount'] as num?)?.toInt() ?? 0,
      supplierCount: (json['supplierCount'] as num?)?.toInt() ?? 0,
      activeContactsCount: (json['activeContactsCount'] as num?)?.toInt() ?? 0,
    );
  }
}

class KhataStatementEntryModel {
  final String id;
  final String transactionType; // CREDIT_SALE, CUSTOMER_COLLECTION, CREDIT_PURCHASE, SUPPLIER_PAYMENT, OPENING_BALANCE_RECEIVABLE, OPENING_BALANCE_PAYABLE, REVERSAL
  final DateTime date;
  final String reference;
  final String description;
  final int debitMinor;
  final int creditMinor;
  final int runningBalanceMinor;
  final String? journalEntryId;
  final bool isReversed;
  final String? originalTransactionId;

  KhataStatementEntryModel({
    required this.id,
    required this.transactionType,
    required this.date,
    required this.reference,
    required this.description,
    required this.debitMinor,
    required this.creditMinor,
    required this.runningBalanceMinor,
    this.journalEntryId,
    required this.isReversed,
    this.originalTransactionId,
  });

  factory KhataStatementEntryModel.fromJson(Map<String, dynamic> json) {
    return KhataStatementEntryModel(
      id: json['id'] as String? ?? json['publicId'] as String? ?? '',
      transactionType: json['transactionType'] as String? ?? '',
      date: json['date'] != null
          ? DateTime.tryParse(json['date'].toString()) ?? DateTime.now()
          : DateTime.now(),
      reference: json['reference'] as String? ?? '',
      description: json['description'] as String? ?? '',
      debitMinor: (json['debitMinor'] as num?)?.toInt() ?? 0,
      creditMinor: (json['creditMinor'] as num?)?.toInt() ?? 0,
      runningBalanceMinor: (json['runningBalanceMinor'] as num?)?.toInt() ?? 0,
      journalEntryId: json['journalEntryId'] as String?,
      isReversed: json['isReversed'] as bool? ?? false,
      originalTransactionId: json['originalTransactionId'] as String?,
    );
  }
}

class ContactStatementModel {
  final String contactId;
  final String contactName;
  final String contactType;
  final DateTime fromDate;
  final DateTime toDate;
  final int openingBalanceMinor;
  final int totalDebitsMinor;
  final int totalCreditsMinor;
  final int closingBalanceMinor;
  final List<KhataStatementEntryModel> entries;

  ContactStatementModel({
    required this.contactId,
    required this.contactName,
    required this.contactType,
    required this.fromDate,
    required this.toDate,
    required this.openingBalanceMinor,
    required this.totalDebitsMinor,
    required this.totalCreditsMinor,
    required this.closingBalanceMinor,
    required this.entries,
  });

  factory ContactStatementModel.fromJson(Map<String, dynamic> json) {
    final entriesRaw = json['entries'] as List<dynamic>? ?? [];
    return ContactStatementModel(
      contactId: json['contactId'] as String? ?? '',
      contactName: json['contactName'] as String? ?? '',
      contactType: json['contactType'] as String? ?? 'CUSTOMER',
      fromDate: json['fromDate'] != null
          ? DateTime.tryParse(json['fromDate'].toString()) ?? DateTime.now()
          : DateTime.now(),
      toDate: json['toDate'] != null
          ? DateTime.tryParse(json['toDate'].toString()) ?? DateTime.now()
          : DateTime.now(),
      openingBalanceMinor: (json['openingBalanceMinor'] as num?)?.toInt() ?? 0,
      totalDebitsMinor: (json['totalDebitsMinor'] as num?)?.toInt() ?? 0,
      totalCreditsMinor: (json['totalCreditsMinor'] as num?)?.toInt() ?? 0,
      closingBalanceMinor: (json['closingBalanceMinor'] as num?)?.toInt() ?? 0,
      entries: entriesRaw
          .map((e) => KhataStatementEntryModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}
