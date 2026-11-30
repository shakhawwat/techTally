import 'dart:math';
import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../../../core/offline/cache_repository.dart';
import '../../../core/offline/connectivity_controller.dart';
import '../../../core/offline/offline_access_policy.dart';
import '../../auth/controllers/auth_controller.dart';
import '../models/inventory_models.dart';

class InventoryController extends ChangeNotifier {
  static final InventoryController _instance = InventoryController._internal();
  factory InventoryController() => _instance;

  final ApiClient _api = ApiClient();
  final CacheRepository _cache = CacheRepository();
  final ConnectivityController _connectivity = ConnectivityController();

  InventorySummaryModel? _summary;
  List<ProductModel> _products = [];
  List<ProductCategoryModel> _categories = [];
  List<StockMovementModel> _movements = [];

  bool _isLoadingSummary = false;
  bool _isLoadingProducts = false;
  bool _isLoadingMovements = false;
  String? _errorMessage;
  String? _currentBusinessId;
  DateTime? _lastSyncAt;
  bool _isOfflineMode = false;

  String _searchQuery = '';
  String? _selectedCategoryId;
  String _statusFilter = 'ALL'; // 'ALL', 'LOW_STOCK', 'OUT_OF_STOCK'

  InventoryController._internal();

  InventorySummaryModel? get summary => _summary;
  List<ProductModel> get products => _products;
  List<ProductCategoryModel> get categories => _categories;
  List<StockMovementModel> get movements => _movements;

  bool get isLoadingSummary => _isLoadingSummary;
  bool get isLoadingProducts => _isLoadingProducts;
  bool get isLoadingMovements => _isLoadingMovements;
  bool get isLoading => _isLoadingSummary || _isLoadingProducts;
  String? get errorMessage => _errorMessage;
  DateTime? get lastSyncAt => _lastSyncAt;
  bool get isOfflineMode => _isOfflineMode || _connectivity.isOffline;

  String get searchQuery => _searchQuery;
  String? get selectedCategoryId => _selectedCategoryId;
  String get statusFilter => _statusFilter;

  List<ProductModel> get filteredProducts {
    return _products.where((prod) {
      if (_selectedCategoryId != null && _selectedCategoryId!.isNotEmpty) {
        if (prod.categoryId != _selectedCategoryId) return false;
      }

      if (_statusFilter == 'LOW_STOCK' && !prod.isLowStock) return false;
      if (_statusFilter == 'OUT_OF_STOCK' && !prod.isOutOfStock) return false;

      if (_searchQuery.trim().isNotEmpty) {
        final query = _searchQuery.trim().toLowerCase();
        final nameMatch = prod.name.toLowerCase().contains(query);
        final bnMatch = prod.nameBn != null && prod.nameBn!.toLowerCase().contains(query);
        final skuMatch = prod.sku.toLowerCase().contains(query);
        final barcodeMatch = prod.barcode != null && prod.barcode!.toLowerCase().contains(query);
        if (!nameMatch && !bnMatch && !skuMatch && !barcodeMatch) return false;
      }

      return true;
    }).toList();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void setCategoryFilter(String? categoryId) {
    _selectedCategoryId = categoryId;
    notifyListeners();
  }

  void setStatusFilter(String filter) {
    _statusFilter = filter;
    notifyListeners();
  }

  String _generateIdempotencyKey(String prefix) {
    final rand = Random().nextInt(999999);
    return '$prefix-${DateTime.now().millisecondsSinceEpoch}-$rand';
  }

  Future<void> loadInventoryData(String businessId, {bool force = false}) async {
    if (!force && _currentBusinessId == businessId && _summary != null) {
      return;
    }

    _currentBusinessId = businessId;
    _isLoadingSummary = true;
    _isLoadingProducts = true;
    _errorMessage = null;
    notifyListeners();

    await Future.wait([
      _fetchSummary(businessId),
      _fetchCategories(businessId),
      _fetchProducts(businessId),
      _fetchMovements(businessId),
    ]);

    _isLoadingSummary = false;
    _isLoadingProducts = false;
    notifyListeners();
  }

  String get _currentUserId => AuthController().currentUser?.id ?? 'default_user';

  Future<void> _fetchSummary(String businessId) async {
    final userId = _currentUserId;
    if (_connectivity.isOnline) {
      try {
        final res = await _api.get('/api/v1/businesses/$businessId/inventory/summary');
        if (res['success'] == true && res['data'] != null) {
          _summary = InventorySummaryModel.fromJson(res['data']);
          await _cache.saveSnapshot(
            userId: userId,
            businessId: businessId,
            dataType: OfflineAccessPolicy.typeFinancialSummary,
            recordKey: 'inventory_summary',
            data: res['data'],
          );
          _lastSyncAt = DateTime.now();
          return;
        }
      } catch (e) {
        debugPrint('Error fetching inventory summary online: $e');
      }
    }

    // Offline / fallback to cached snapshot
    final cached = await _cache.getSnapshot(
      userId: userId,
      businessId: businessId,
      dataType: OfflineAccessPolicy.typeFinancialSummary,
      recordKey: 'inventory_summary',
      isAuthenticated: AuthController().isAuthenticated,
    );
    if (cached != null) {
      _summary = InventorySummaryModel.fromJson(cached as Map<String, dynamic>);
      final meta = await _cache.getMetadata(
        userId: userId,
        businessId: businessId,
        dataType: OfflineAccessPolicy.typeFinancialSummary,
        recordKey: 'inventory_summary',
      );
      if (meta != null) _lastSyncAt = meta.lastSyncAt;
      _isOfflineMode = true;
    }
  }

  Future<void> _fetchCategories(String businessId) async {
    final userId = _currentUserId;
    if (_connectivity.isOnline) {
      try {
        final res = await _api.get('/api/v1/businesses/$businessId/product-categories');
        if (res['success'] == true && res['data'] != null) {
          final list = res['data'] as List<dynamic>;
          _categories = list.map((c) => ProductCategoryModel.fromJson(c)).toList();
          await _cache.saveSnapshot(
            userId: userId,
            businessId: businessId,
            dataType: OfflineAccessPolicy.typeProductCategories,
            recordKey: 'categories_list',
            data: list,
          );
          _lastSyncAt = DateTime.now();
          return;
        }
      } catch (e) {
        debugPrint('Error fetching product categories online: $e');
      }
    }

    // Offline / fallback to cached snapshot
    final cached = await _cache.getSnapshot(
      userId: userId,
      businessId: businessId,
      dataType: OfflineAccessPolicy.typeProductCategories,
      recordKey: 'categories_list',
    );
    if (cached != null) {
      final list = cached as List<dynamic>;
      _categories = list.map((c) => ProductCategoryModel.fromJson(c as Map<String, dynamic>)).toList();
      final meta = await _cache.getMetadata(
        userId: userId,
        businessId: businessId,
        dataType: OfflineAccessPolicy.typeProductCategories,
        recordKey: 'categories_list',
      );
      if (meta != null) _lastSyncAt = meta.lastSyncAt;
      _isOfflineMode = true;
    }
  }

  Future<void> _fetchProducts(String businessId) async {
    final userId = _currentUserId;
    if (_connectivity.isOnline) {
      try {
        final res = await _api.get('/api/v1/businesses/$businessId/products?limit=100');
        if (res['success'] == true && res['data'] != null) {
          final items = res['data']['products'] as List<dynamic>? ?? [];
          _products = items.map((p) => ProductModel.fromJson(p)).toList();
          await _cache.saveSnapshot(
            userId: userId,
            businessId: businessId,
            dataType: OfflineAccessPolicy.typeProductCatalog,
            recordKey: 'products_list',
            data: items,
          );
          _lastSyncAt = DateTime.now();
          _isOfflineMode = false;
          return;
        } else {
          _errorMessage = res['error']?['message']?.toString() ?? 'Failed to load products';
        }
      } catch (e) {
        _errorMessage = e.toString();
      }
    }

    // Offline / fallback to cached snapshot
    final cached = await _cache.getSnapshot(
      userId: userId,
      businessId: businessId,
      dataType: OfflineAccessPolicy.typeProductCatalog,
      recordKey: 'products_list',
    );
    if (cached != null) {
      final items = cached as List<dynamic>;
      _products = items.map((p) => ProductModel.fromJson(p as Map<String, dynamic>)).toList();
      final meta = await _cache.getMetadata(
        userId: userId,
        businessId: businessId,
        dataType: OfflineAccessPolicy.typeProductCatalog,
        recordKey: 'products_list',
      );
      if (meta != null) _lastSyncAt = meta.lastSyncAt;
      _isOfflineMode = true;
      _errorMessage = null;
    }
  }

  Future<void> _fetchMovements(String businessId, {String? productId}) async {
    _isLoadingMovements = true;
    try {
      String path = '/api/v1/businesses/$businessId/inventory/movements?limit=50';
      if (productId != null) {
        path += '&productId=$productId';
      }
      final res = await _api.get(path);
      if (res['success'] == true && res['data'] != null) {
        final items = res['data']['movements'] as List<dynamic>? ?? [];
        _movements = items.map((m) => StockMovementModel.fromJson(m)).toList();
      }
    } catch (e) {
      debugPrint('Error fetching stock movements: $e');
    } finally {
      _isLoadingMovements = false;
      notifyListeners();
    }
  }

  Future<bool> createProduct({
    required String name,
    String? nameBn,
    String? description,
    required String sku,
    String? barcode,
    String? categoryId,
    String unit = 'PIECE',
    required int purchasePriceMinor,
    required int sellingPriceMinor,
    int lowStockThreshold = 5,
    bool trackInventory = true,
  }) async {
    if (_currentBusinessId == null) return false;
    if (!_connectivity.isOnlineAndReachable) {
      _errorMessage = 'Internet connection required to complete this financial transaction.';
      notifyListeners();
      return false;
    }
    final businessId = _currentBusinessId!;

    try {
      final body = {
        'name': name.trim(),
        if (nameBn != null && nameBn.trim().isNotEmpty) 'nameBn': nameBn.trim(),
        if (description != null && description.trim().isNotEmpty) 'description': description.trim(),
        'sku': sku.trim().toUpperCase(),
        if (barcode != null && barcode.trim().isNotEmpty) 'barcode': barcode.trim(),
        if (categoryId != null && categoryId.isNotEmpty) 'categoryId': categoryId,
        'unit': unit,
        'purchasePriceMinor': purchasePriceMinor,
        'sellingPriceMinor': sellingPriceMinor,
        'lowStockThreshold': lowStockThreshold,
        'trackInventory': trackInventory,
      };

      final res = await _api.post('/api/v1/businesses/$businessId/products', body: body);
      if (res['success'] == true) {
        await loadInventoryData(businessId, force: true);
        return true;
      } else {
        _errorMessage = res['error']?['message']?.toString() ?? 'Failed to create product';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> recordOpeningStock({
    required String productId,
    required double quantity,
    required int unitCostMinor,
    String? notes,
  }) async {
    if (_currentBusinessId == null) return false;
    if (!_connectivity.isOnlineAndReachable) {
      _errorMessage = 'Internet connection required to complete this financial transaction.';
      notifyListeners();
      return false;
    }
    final businessId = _currentBusinessId!;

    try {
      final body = {
        'productPublicId': productId,
        'quantity': quantity,
        'unitCostMinor': unitCostMinor,
        if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
      };

      final key = _generateIdempotencyKey('opn');
      final res = await _api.post(
        '/api/v1/businesses/$businessId/inventory/opening-stock',
        body: body,
        headers: {'x-idempotency-key': key},
      );

      if (res['success'] == true) {
        await loadInventoryData(businessId, force: true);
        return true;
      } else {
        _errorMessage = res['error']?['message']?.toString() ?? 'Failed to record opening stock';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> recordStockAdjustment({
    required String productId,
    required String movementType, // 'STOCK_ADJUSTMENT_IN' or 'STOCK_ADJUSTMENT_OUT'
    required double quantity,
    required String unit,
    required String reason,
    String? notes,
  }) async {
    if (_currentBusinessId == null) return false;
    if (!_connectivity.isOnlineAndReachable) {
      _errorMessage = 'Internet connection required to complete this financial transaction.';
      notifyListeners();
      return false;
    }
    final businessId = _currentBusinessId!;

    try {
      final body = {
        'productPublicId': productId,
        'movementType': movementType,
        'quantity': quantity,
        'unit': unit,
        'reason': reason,
        if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
      };

      final key = _generateIdempotencyKey('adj');
      final res = await _api.post(
        '/api/v1/businesses/$businessId/inventory/adjustments',
        body: body,
        headers: {'x-idempotency-key': key},
      );

      if (res['success'] == true) {
        await loadInventoryData(businessId, force: true);
        return true;
      } else {
        _errorMessage = res['error']?['message']?.toString() ?? 'Failed to record stock adjustment';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> createCategory({
    required String name,
    String? nameBn,
    String? description,
  }) async {
    if (_currentBusinessId == null) return false;
    if (!_connectivity.isOnlineAndReachable) {
      _errorMessage = 'Internet connection required to complete this financial transaction.';
      notifyListeners();
      return false;
    }
    final businessId = _currentBusinessId!;

    try {
      final body = {
        'name': name.trim(),
        if (nameBn != null && nameBn.trim().isNotEmpty) 'nameBn': nameBn.trim(),
        if (description != null && description.trim().isNotEmpty) 'description': description.trim(),
      };

      final res = await _api.post('/api/v1/businesses/$businessId/product-categories', body: body);
      if (res['success'] == true) {
        await _fetchCategories(businessId);
        notifyListeners();
        return true;
      } else {
        _errorMessage = res['error']?['message']?.toString() ?? 'Failed to create category';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> reverseMovement(String movementId, String reason) async {
    if (_currentBusinessId == null) return false;
    if (!_connectivity.isOnlineAndReachable) {
      _errorMessage = 'Internet connection required to complete this financial transaction.';
      notifyListeners();
      return false;
    }
    final businessId = _currentBusinessId!;

    try {
      final body = {'reason': reason.trim()};
      final res = await _api.post(
        '/api/v1/businesses/$businessId/inventory/movements/$movementId/reverse',
        body: body,
      );

      if (res['success'] == true) {
        await loadInventoryData(businessId, force: true);
        return true;
      } else {
        _errorMessage = res['error']?['message']?.toString() ?? 'Failed to reverse movement';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }
}
