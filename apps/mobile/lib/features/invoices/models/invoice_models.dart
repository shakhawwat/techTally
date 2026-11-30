class InvoiceLineItemModel {
  final String? productPublicId;
  final String productName;
  final String? sku;
  final int quantity;
  final String unit;
  final int unitPriceMinor;
  final int lineDiscountMinor;
  final int lineTaxMinor;
  final int lineTotalMinor;

  InvoiceLineItemModel({
    this.productPublicId,
    required this.productName,
    this.sku,
    required this.quantity,
    this.unit = 'PIECE',
    required this.unitPriceMinor,
    this.lineDiscountMinor = 0,
    this.lineTaxMinor = 0,
    required this.lineTotalMinor,
  });

  factory InvoiceLineItemModel.fromJson(Map<String, dynamic> json) {
    return InvoiceLineItemModel(
      productPublicId: json['productPublicId'] as String?,
      productName: json['productName'] as String? ?? '',
      sku: json['sku'] as String?,
      quantity: (json['quantity'] as num?)?.toInt() ?? 1,
      unit: json['unit'] as String? ?? 'PIECE',
      unitPriceMinor: (json['unitPriceMinor'] as num?)?.toInt() ?? 0,
      lineDiscountMinor: (json['lineDiscountMinor'] as num?)?.toInt() ?? 0,
      lineTaxMinor: (json['lineTaxMinor'] as num?)?.toInt() ?? 0,
      lineTotalMinor: (json['lineTotalMinor'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (productPublicId != null) 'productPublicId': productPublicId,
      'productName': productName,
      if (sku != null) 'sku': sku,
      'quantity': quantity,
      'unit': unit,
      'unitPriceMinor': unitPriceMinor,
      'lineDiscountMinor': lineDiscountMinor,
    };
  }
}
