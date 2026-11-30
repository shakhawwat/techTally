class InventorySummaryModel {
  final int totalProducts;
  final int activeProducts;
  final int lowStockCount;
  final int outOfStockCount;
  final int totalStockValueMinor;
  final int ledgerInventoryAssetMinor;
  final bool isReconciled;

  InventorySummaryModel({
    required this.totalProducts,
    required this.activeProducts,
    required this.lowStockCount,
    required this.outOfStockCount,
    required this.totalStockValueMinor,
    required this.ledgerInventoryAssetMinor,
    required this.isReconciled,
  });

  factory InventorySummaryModel.fromJson(Map<String, dynamic> json) {
    return InventorySummaryModel(
      totalProducts: json['totalProducts'] ?? 0,
      activeProducts: json['activeProducts'] ?? 0,
      lowStockCount: json['lowStockCount'] ?? 0,
      outOfStockCount: json['outOfStockCount'] ?? 0,
      totalStockValueMinor: json['totalStockValueMinor'] ?? 0,
      ledgerInventoryAssetMinor: json['ledgerInventoryAssetMinor'] ?? 0,
      isReconciled: json['isReconciled'] ?? false,
    );
  }
}

class ProductCategoryModel {
  final String id;
  final String businessId;
  final String name;
  final String? nameBn;
  final String slug;
  final String? description;
  final String? parentCategoryId;

  ProductCategoryModel({
    required this.id,
    required this.businessId,
    required this.name,
    this.nameBn,
    required this.slug,
    this.description,
    this.parentCategoryId,
  });

  factory ProductCategoryModel.fromJson(Map<String, dynamic> json) {
    return ProductCategoryModel(
      id: json['id'] ?? '',
      businessId: json['businessId'] ?? '',
      name: json['name'] ?? '',
      nameBn: json['nameBn'],
      slug: json['slug'] ?? '',
      description: json['description'],
      parentCategoryId: json['parentCategoryId'],
    );
  }
}

class ProductModel {
  final String id;
  final String businessId;
  final String name;
  final String? nameBn;
  final String? description;
  final String? categoryId;
  final String? categoryName;
  final String? brand;
  final String sku;
  final String? barcode;
  final String productType;
  final String unit;
  final int purchasePriceMinor;
  final int sellingPriceMinor;
  final int lowStockThreshold;
  final bool trackInventory;
  final String status;
  final int currentStockQuantity;
  final int stockValuationMinor;
  final int averageUnitCostMinor;
  final String createdAt;
  final String updatedAt;

  ProductModel({
    required this.id,
    required this.businessId,
    required this.name,
    this.nameBn,
    this.description,
    this.categoryId,
    this.categoryName,
    this.brand,
    required this.sku,
    this.barcode,
    required this.productType,
    required this.unit,
    required this.purchasePriceMinor,
    required this.sellingPriceMinor,
    required this.lowStockThreshold,
    required this.trackInventory,
    required this.status,
    required this.currentStockQuantity,
    required this.stockValuationMinor,
    required this.averageUnitCostMinor,
    required this.createdAt,
    required this.updatedAt,
  });

  bool get isLowStock => currentStockQuantity <= lowStockThreshold && currentStockQuantity > 0;
  bool get isOutOfStock => currentStockQuantity <= 0;

  String get displayName => (nameBn != null && nameBn!.trim().isNotEmpty) ? nameBn! : name;

  factory ProductModel.fromJson(Map<String, dynamic> json) {
    return ProductModel(
      id: json['id'] ?? '',
      businessId: json['businessId'] ?? '',
      name: json['name'] ?? '',
      nameBn: json['nameBn'],
      description: json['description'],
      categoryId: json['categoryId'],
      categoryName: json['categoryName'],
      brand: json['brand'],
      sku: json['sku'] ?? '',
      barcode: json['barcode'],
      productType: json['productType'] ?? 'PHYSICAL',
      unit: json['unit'] ?? 'PIECE',
      purchasePriceMinor: json['purchasePriceMinor'] ?? 0,
      sellingPriceMinor: json['sellingPriceMinor'] ?? 0,
      lowStockThreshold: json['lowStockThreshold'] ?? 5,
      trackInventory: json['trackInventory'] ?? true,
      status: json['status'] ?? 'ACTIVE',
      currentStockQuantity: json['currentStockQuantity'] ?? 0,
      stockValuationMinor: json['stockValuationMinor'] ?? 0,
      averageUnitCostMinor: json['averageUnitCostMinor'] ?? 0,
      createdAt: json['createdAt'] ?? '',
      updatedAt: json['updatedAt'] ?? '',
    );
  }
}

class StockMovementModel {
  final String id;
  final String businessId;
  final String productId;
  final String? productName;
  final String? productNameBn;
  final String movementType;
  final double quantity;
  final String unit;
  final int? unitCostMinor;
  final int? totalCostMinor;
  final String status;
  final String? reason;
  final String? notes;
  final String? referenceType;
  final String? referenceId;
  final String? idempotencyKey;
  final String createdAt;

  StockMovementModel({
    required this.id,
    required this.businessId,
    required this.productId,
    this.productName,
    this.productNameBn,
    required this.movementType,
    required this.quantity,
    required this.unit,
    this.unitCostMinor,
    this.totalCostMinor,
    required this.status,
    this.reason,
    this.notes,
    this.referenceType,
    this.referenceId,
    this.idempotencyKey,
    required this.createdAt,
  });

  bool get isInflow =>
      movementType == 'OPENING_STOCK' ||
      movementType == 'STOCK_RECEIPT' ||
      movementType == 'STOCK_ADJUSTMENT_IN' ||
      movementType == 'PURCHASE_RECEIPT' ||
      movementType == 'SALES_RETURN';

  factory StockMovementModel.fromJson(Map<String, dynamic> json) {
    return StockMovementModel(
      id: json['id'] ?? '',
      businessId: json['businessId'] ?? '',
      productId: json['productId'] ?? '',
      productName: json['productName'],
      productNameBn: json['productNameBn'],
      movementType: json['movementType'] ?? '',
      quantity: (json['quantity'] is num) ? (json['quantity'] as num).toDouble() : 0.0,
      unit: json['unit'] ?? 'PIECE',
      unitCostMinor: json['unitCostMinor'],
      totalCostMinor: json['totalCostMinor'],
      status: json['status'] ?? 'POSTED',
      reason: json['reason'],
      notes: json['notes'],
      referenceType: json['referenceType'],
      referenceId: json['referenceId'],
      idempotencyKey: json['idempotencyKey'],
      createdAt: json['createdAt'] ?? '',
    );
  }
}
