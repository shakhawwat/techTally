import '../../invoices/models/invoice_models.dart';

class SalesInvoiceModel {
  final String publicId;
  final String businessPublicId;
  final String invoiceNumber;
  final String? customerPublicId;
  final String? customerName;
  final String invoiceDate;
  final String dueDate;
  final String currency;
  final String paymentType; // 'CASH' | 'CREDIT'
  final List<InvoiceLineItemModel> lineItems;
  final int subtotalMinor;
  final int discountMinor;
  final int taxMinor;
  final int totalMinor;
  final int paidMinor;
  final int outstandingMinor;
  final String invoiceStatus; // 'DRAFT' | 'ISSUED' | 'VOID'
  final String paymentStatus; // 'UNPAID' | 'PARTIALLY_PAID' | 'PAID'
  final String? description;
  final String? journalPublicId;
  final String? cogsJournalPublicId;
  final List<String> inventoryMovementReferences;
  final String? khataTransactionPublicId;
  final String? cashTransactionPublicId;
  final String createdAt;
  final String updatedAt;

  SalesInvoiceModel({
    required this.publicId,
    required this.businessPublicId,
    required this.invoiceNumber,
    this.customerPublicId,
    this.customerName,
    required this.invoiceDate,
    required this.dueDate,
    this.currency = 'BDT',
    required this.paymentType,
    required this.lineItems,
    required this.subtotalMinor,
    this.discountMinor = 0,
    this.taxMinor = 0,
    required this.totalMinor,
    required this.paidMinor,
    required this.outstandingMinor,
    required this.invoiceStatus,
    required this.paymentStatus,
    this.description,
    this.journalPublicId,
    this.cogsJournalPublicId,
    this.inventoryMovementReferences = const [],
    this.khataTransactionPublicId,
    this.cashTransactionPublicId,
    required this.createdAt,
    required this.updatedAt,
  });

  factory SalesInvoiceModel.fromJson(Map<String, dynamic> json) {
    return SalesInvoiceModel(
      publicId: json['publicId'] as String? ?? json['id'] as String? ?? '',
      businessPublicId: json['businessPublicId'] as String? ?? '',
      invoiceNumber: json['invoiceNumber'] as String? ?? '',
      customerPublicId: json['customerPublicId'] as String?,
      customerName: json['customerName'] as String?,
      invoiceDate: json['invoiceDate'] as String? ?? DateTime.now().toIso8601String(),
      dueDate: json['dueDate'] as String? ?? DateTime.now().toIso8601String(),
      currency: json['currency'] as String? ?? 'BDT',
      paymentType: json['paymentType'] as String? ?? 'CASH',
      lineItems: (json['lineItems'] as List<dynamic>?)
              ?.map((item) => InvoiceLineItemModel.fromJson(item as Map<String, dynamic>))
              .toList() ??
          [],
      subtotalMinor: (json['subtotalMinor'] as num?)?.toInt() ?? 0,
      discountMinor: (json['discountMinor'] as num?)?.toInt() ?? 0,
      taxMinor: (json['taxMinor'] as num?)?.toInt() ?? 0,
      totalMinor: (json['totalMinor'] as num?)?.toInt() ?? 0,
      paidMinor: (json['paidMinor'] as num?)?.toInt() ?? 0,
      outstandingMinor: (json['outstandingMinor'] as num?)?.toInt() ?? 0,
      invoiceStatus: json['invoiceStatus'] as String? ?? 'DRAFT',
      paymentStatus: json['paymentStatus'] as String? ?? 'UNPAID',
      description: json['description'] as String?,
      journalPublicId: json['journalPublicId'] as String?,
      cogsJournalPublicId: json['cogsJournalPublicId'] as String?,
      inventoryMovementReferences: (json['inventoryMovementReferences'] as List<dynamic>?)
              ?.map((ref) => ref.toString())
              .toList() ??
          [],
      khataTransactionPublicId: json['khataTransactionPublicId'] as String?,
      cashTransactionPublicId: json['cashTransactionPublicId'] as String?,
      createdAt: json['createdAt'] as String? ?? DateTime.now().toIso8601String(),
      updatedAt: json['updatedAt'] as String? ?? DateTime.now().toIso8601String(),
    );
  }
}

class SalesSummaryModel {
  final int totalSalesMinor;
  final int cashSalesMinor;
  final int creditSalesMinor;
  final int outstandingReceivablesMinor;
  final int totalInvoicesCount;
  final int unpaidInvoicesCount;
  final int partiallyPaidInvoicesCount;
  final int paidInvoicesCount;
  final int totalCogsMinor;
  final String currency;

  SalesSummaryModel({
    required this.totalSalesMinor,
    required this.cashSalesMinor,
    required this.creditSalesMinor,
    required this.outstandingReceivablesMinor,
    required this.totalInvoicesCount,
    required this.unpaidInvoicesCount,
    required this.partiallyPaidInvoicesCount,
    required this.paidInvoicesCount,
    this.totalCogsMinor = 0,
    this.currency = 'BDT',
  });

  factory SalesSummaryModel.fromJson(Map<String, dynamic> json) {
    return SalesSummaryModel(
      totalSalesMinor: (json['totalSalesMinor'] as num?)?.toInt() ?? 0,
      cashSalesMinor: (json['cashSalesMinor'] as num?)?.toInt() ?? 0,
      creditSalesMinor: (json['creditSalesMinor'] as num?)?.toInt() ?? 0,
      outstandingReceivablesMinor: (json['outstandingReceivablesMinor'] as num?)?.toInt() ?? 0,
      totalInvoicesCount: (json['totalInvoicesCount'] as num?)?.toInt() ?? 0,
      unpaidInvoicesCount: (json['unpaidInvoicesCount'] as num?)?.toInt() ?? 0,
      partiallyPaidInvoicesCount: (json['partiallyPaidInvoicesCount'] as num?)?.toInt() ?? 0,
      paidInvoicesCount: (json['paidInvoicesCount'] as num?)?.toInt() ?? 0,
      totalCogsMinor: (json['totalCogsMinor'] as num?)?.toInt() ?? 0,
      currency: json['currency'] as String? ?? 'BDT',
    );
  }
}
