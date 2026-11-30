class PosProductModel {
  final String id;
  final String name;
  final String? nameBn;
  final String sku;
  final String? barcode;
  final int sellingPriceMinor;
  final String unit;
  final num availableStock;
  final String productType; // 'PHYSICAL' | 'SERVICE'
  final String status;
  final bool isLowStock;

  PosProductModel({
    required this.id,
    required this.name,
    this.nameBn,
    required this.sku,
    this.barcode,
    required this.sellingPriceMinor,
    required this.unit,
    required this.availableStock,
    required this.productType,
    required this.status,
    this.isLowStock = false,
  });

  factory PosProductModel.fromJson(Map<String, dynamic> json) {
    return PosProductModel(
      id: json['id'] as String? ?? json['publicId'] as String? ?? '',
      name: json['name'] as String? ?? '',
      nameBn: json['nameBn'] as String?,
      sku: json['sku'] as String? ?? '',
      barcode: json['barcode'] as String?,
      sellingPriceMinor: (json['sellingPriceMinor'] as num?)?.toInt() ?? 0,
      unit: json['unit'] as String? ?? 'PIECE',
      availableStock: (json['availableStock'] as num?) ?? 0,
      productType: json['productType'] as String? ?? 'PHYSICAL',
      status: json['status'] as String? ?? 'ACTIVE',
      isLowStock: json['isLowStock'] as bool? ?? false,
    );
  }
}

class PosCartLineItem {
  final String productPublicId;
  final String productName;
  final String? sku;
  int quantity;
  final String unit;
  final int unitPriceMinor;
  int lineDiscountMinor;
  final num? availableStock;
  final String productType;

  PosCartLineItem({
    required this.productPublicId,
    required this.productName,
    this.sku,
    required this.quantity,
    required this.unit,
    required this.unitPriceMinor,
    this.lineDiscountMinor = 0,
    this.availableStock,
    this.productType = 'PHYSICAL',
  });

  int get lineTotalMinor => (quantity * unitPriceMinor) - lineDiscountMinor;

  Map<String, dynamic> toJson() => {
        'productPublicId': productPublicId,
        'productName': productName,
        if (sku != null) 'sku': sku,
        'quantity': quantity,
        'unit': unit,
        'unitPriceMinor': unitPriceMinor,
        'lineDiscountMinor': lineDiscountMinor,
      };
}

class PosCartCalculationResult {
  final int subtotalMinor;
  final int discountMinor;
  final int taxMinor;
  final int totalMinor;
  final int changeDueMinor;
  final bool isValid;

  PosCartCalculationResult({
    required this.subtotalMinor,
    required this.discountMinor,
    required this.taxMinor,
    required this.totalMinor,
    required this.changeDueMinor,
    required this.isValid,
  });

  factory PosCartCalculationResult.fromJson(Map<String, dynamic> json) {
    return PosCartCalculationResult(
      subtotalMinor: (json['subtotalMinor'] as num?)?.toInt() ?? 0,
      discountMinor: (json['discountMinor'] as num?)?.toInt() ?? 0,
      taxMinor: (json['taxMinor'] as num?)?.toInt() ?? 0,
      totalMinor: (json['totalMinor'] as num?)?.toInt() ?? 0,
      changeDueMinor: (json['changeDueMinor'] as num?)?.toInt() ?? 0,
      isValid: json['isValid'] as bool? ?? true,
    );
  }
}

class PosCheckoutResult {
  final String id;
  final String receiptNumber;
  final String invoiceNumber;
  final String? customerName;
  final String? customerPublicId;
  final String? cashierName;
  final String checkoutType; // 'CASH' | 'CREDIT' | 'PARTIAL' | 'BANK'
  final int subtotalMinor;
  final int discountMinor;
  final int totalMinor;
  final int paidMinor;
  final int changeDueMinor;
  final int outstandingMinor;
  final String transactionDate;
  final List<dynamic> lineItems;

  PosCheckoutResult({
    required this.id,
    required this.receiptNumber,
    required this.invoiceNumber,
    this.customerName,
    this.customerPublicId,
    this.cashierName,
    required this.checkoutType,
    required this.subtotalMinor,
    required this.discountMinor,
    required this.totalMinor,
    required this.paidMinor,
    required this.changeDueMinor,
    required this.outstandingMinor,
    required this.transactionDate,
    required this.lineItems,
  });

  factory PosCheckoutResult.fromJson(Map<String, dynamic> json) {
    return PosCheckoutResult(
      id: json['id'] as String? ?? '',
      receiptNumber: json['receiptNumber'] as String? ?? '',
      invoiceNumber: json['invoiceNumber'] as String? ?? '',
      customerName: json['customerName'] as String?,
      customerPublicId: json['customerPublicId'] as String?,
      cashierName: json['cashierName'] as String?,
      checkoutType: json['checkoutType'] as String? ?? 'CASH',
      subtotalMinor: (json['subtotalMinor'] as num?)?.toInt() ?? 0,
      discountMinor: (json['discountMinor'] as num?)?.toInt() ?? 0,
      totalMinor: (json['totalMinor'] as num?)?.toInt() ?? 0,
      paidMinor: (json['paidMinor'] as num?)?.toInt() ?? 0,
      changeDueMinor: (json['changeDueMinor'] as num?)?.toInt() ?? 0,
      outstandingMinor: (json['outstandingMinor'] as num?)?.toInt() ?? 0,
      transactionDate: json['transactionDate'] as String? ?? DateTime.now().toIso8601String(),
      lineItems: json['lineItems'] as List<dynamic>? ?? [],
    );
  }
}

class PosSummaryModel {
  final int todayTotalSalesMinor;
  final int todaySalesCount;
  final int todayCashSalesMinor;
  final int todayCreditSalesMinor;
  final int todayPartialSalesMinor;
  final int todayCollectedMinor;
  final int todayOutstandingMinor;

  PosSummaryModel({
    required this.todayTotalSalesMinor,
    required this.todaySalesCount,
    required this.todayCashSalesMinor,
    required this.todayCreditSalesMinor,
    required this.todayPartialSalesMinor,
    required this.todayCollectedMinor,
    required this.todayOutstandingMinor,
  });

  factory PosSummaryModel.fromJson(Map<String, dynamic> json) {
    return PosSummaryModel(
      todayTotalSalesMinor: (json['todayTotalSalesMinor'] as num?)?.toInt() ?? 0,
      todaySalesCount: (json['todaySalesCount'] as num?)?.toInt() ?? 0,
      todayCashSalesMinor: (json['todayCashSalesMinor'] as num?)?.toInt() ?? 0,
      todayCreditSalesMinor: (json['todayCreditSalesMinor'] as num?)?.toInt() ?? 0,
      todayPartialSalesMinor: (json['todayPartialSalesMinor'] as num?)?.toInt() ?? 0,
      todayCollectedMinor: (json['todayCollectedMinor'] as num?)?.toInt() ?? 0,
      todayOutstandingMinor: (json['todayOutstandingMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class PosDailyReportModel {
  final PosSummaryModel summary;
  final List<PosTopProductModel> topSellingProducts;
  final List<PosCashierSalesModel> salesByCashier;

  PosDailyReportModel({
    required this.summary,
    required this.topSellingProducts,
    required this.salesByCashier,
  });

  factory PosDailyReportModel.fromJson(Map<String, dynamic> json) {
    final summaryJson = json['summary'] as Map<String, dynamic>? ?? {};
    final topList = json['topSellingProducts'] as List<dynamic>? ?? [];
    final cashierList = json['salesByCashier'] as List<dynamic>? ?? [];

    return PosDailyReportModel(
      summary: PosSummaryModel.fromJson(summaryJson),
      topSellingProducts: topList
          .map((item) => PosTopProductModel.fromJson(item as Map<String, dynamic>))
          .toList(),
      salesByCashier: cashierList
          .map((item) => PosCashierSalesModel.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }
}

class PosTopProductModel {
  final String productName;
  final num quantitySold;
  final int totalRevenueMinor;

  PosTopProductModel({
    required this.productName,
    required this.quantitySold,
    required this.totalRevenueMinor,
  });

  factory PosTopProductModel.fromJson(Map<String, dynamic> json) {
    return PosTopProductModel(
      productName: json['productName'] as String? ?? 'Product',
      quantitySold: (json['quantitySold'] as num?) ?? 0,
      totalRevenueMinor: (json['totalRevenueMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class PosCashierSalesModel {
  final String cashierName;
  final int salesCount;
  final int totalSalesMinor;
  final int cashCollectedMinor;

  PosCashierSalesModel({
    required this.cashierName,
    required this.salesCount,
    required this.totalSalesMinor,
    required this.cashCollectedMinor,
  });

  factory PosCashierSalesModel.fromJson(Map<String, dynamic> json) {
    return PosCashierSalesModel(
      cashierName: json['cashierName'] as String? ?? 'Cashier',
      salesCount: (json['salesCount'] as num?)?.toInt() ?? 0,
      totalSalesMinor: (json['totalSalesMinor'] as num?)?.toInt() ?? 0,
      cashCollectedMinor: (json['cashCollectedMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class PosSessionModel {
  final String id;
  final String businessId;
  final String? terminalPublicId;
  final String? terminalName;
  final String? cashierName;
  final String status; // 'OPEN' | 'CLOSED'
  final String openedAt;
  final String? closedAt;
  final int salesCount;
  final int cashSalesMinor;
  final int creditSalesMinor;
  final int totalSalesMinor;

  PosSessionModel({
    required this.id,
    required this.businessId,
    this.terminalPublicId,
    this.terminalName,
    this.cashierName,
    required this.status,
    required this.openedAt,
    this.closedAt,
    required this.salesCount,
    required this.cashSalesMinor,
    required this.creditSalesMinor,
    required this.totalSalesMinor,
  });

  factory PosSessionModel.fromJson(Map<String, dynamic> json) {
    return PosSessionModel(
      id: json['id'] as String? ?? '',
      businessId: json['businessId'] as String? ?? '',
      terminalPublicId: json['terminalPublicId'] as String?,
      terminalName: json['terminalName'] as String?,
      cashierName: json['cashierName'] as String?,
      status: json['status'] as String? ?? 'OPEN',
      openedAt: json['openedAt'] as String? ?? DateTime.now().toIso8601String(),
      closedAt: json['closedAt'] as String?,
      salesCount: (json['salesCount'] as num?)?.toInt() ?? 0,
      cashSalesMinor: (json['cashSalesMinor'] as num?)?.toInt() ?? 0,
      creditSalesMinor: (json['creditSalesMinor'] as num?)?.toInt() ?? 0,
      totalSalesMinor: (json['totalSalesMinor'] as num?)?.toInt() ?? 0,
    );
  }
}

class PosTerminalModel {
  final String id;
  final String terminalName;
  final String status;

  PosTerminalModel({
    required this.id,
    required this.terminalName,
    required this.status,
  });

  factory PosTerminalModel.fromJson(Map<String, dynamic> json) {
    return PosTerminalModel(
      id: json['id'] as String? ?? '',
      terminalName: json['terminalName'] as String? ?? 'Counter',
      status: json['status'] as String? ?? 'ACTIVE',
    );
  }
}
