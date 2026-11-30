import 'dart:math';
import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../../../core/offline/cache_repository.dart';
import '../../../core/offline/connectivity_controller.dart';
import '../../../core/offline/financial_guard.dart';
import '../../../core/offline/offline_access_policy.dart';
import '../../auth/controllers/auth_controller.dart';
import '../models/pos_models.dart';

class PosController extends ChangeNotifier {
  static final PosController _instance = PosController._internal();
  factory PosController() => _instance;

  final ApiClient _api = ApiClient();
  final CacheRepository _cache = CacheRepository();
  final ConnectivityController _connectivity = ConnectivityController();

  List<PosProductModel> _products = [];
  final List<PosCartLineItem> _cartItems = [];
  int _orderDiscountMinor = 0;
  Map<String, dynamic>? _selectedCustomer;
  PosCartCalculationResult? _calculation;
  PosSummaryModel? _summary;
  PosDailyReportModel? _dailyReport;
  List<PosCheckoutResult> _transactions = [];
  List<PosTerminalModel> _terminals = [];
  PosSessionModel? _activeSession;
  String? _currentBusinessId;

  bool _isLoading = false;
  String? _errorMessage;
  String _productSearchQuery = '';

  PosController._internal();

  List<PosProductModel> get products => _products;
  List<PosCartLineItem> get cartItems => List.unmodifiable(_cartItems);
  int get orderDiscountMinor => _orderDiscountMinor;
  Map<String, dynamic>? get selectedCustomer => _selectedCustomer;
  PosCartCalculationResult? get calculation => _calculation;
  PosSummaryModel? get summary => _summary;
  PosDailyReportModel? get dailyReport => _dailyReport;
  List<PosCheckoutResult> get transactions => _transactions;
  List<PosTerminalModel> get terminals => _terminals;
  PosSessionModel? get activeSession => _activeSession;
  String? get currentBusinessId => _currentBusinessId;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  String get productSearchQuery => _productSearchQuery;

  int get cartItemsCount => _cartItems.fold<int>(0, (acc, it) => acc + it.quantity);

  int get cartSubtotalMinor => _cartItems.fold<int>(
        0,
        (acc, it) => acc + (it.quantity * it.unitPriceMinor),
      );

  int get cartTotalDiscountMinor =>
      _cartItems.fold<int>(0, (acc, it) => acc + it.lineDiscountMinor) + _orderDiscountMinor;

  int get cartGrandTotalMinor =>
      _calculation?.totalMinor ?? max(0, cartSubtotalMinor - cartTotalDiscountMinor);

  List<PosProductModel> get filteredProducts {
    if (_productSearchQuery.trim().isEmpty) return _products;
    final q = _productSearchQuery.trim().toLowerCase();
    return _products.where((p) {
      final matchName = p.name.toLowerCase().contains(q);
      final matchBn = p.nameBn?.toLowerCase().contains(q) ?? false;
      final matchSku = p.sku.toLowerCase().contains(q);
      final matchBar = p.barcode?.toLowerCase().contains(q) ?? false;
      return matchName || matchBn || matchSku || matchBar;
    }).toList();
  }

  void setProductSearchQuery(String query) {
    _productSearchQuery = query;
    notifyListeners();
  }

  void selectCustomer(Map<String, dynamic>? customer) {
    _selectedCustomer = customer;
    notifyListeners();
  }

  void setOrderDiscount(int discountMinor) {
    _orderDiscountMinor = max(0, discountMinor);
    notifyListeners();
  }

  // Cart operations
  bool addToCart(PosProductModel product) {
    if (product.productType == 'PHYSICAL' && product.availableStock <= 0) {
      return false;
    }

    final existingIdx = _cartItems.indexWhere((it) => it.productPublicId == product.id);
    if (existingIdx >= 0) {
      final item = _cartItems[existingIdx];
      if (item.productType == 'PHYSICAL' &&
          item.availableStock != null &&
          item.quantity + 1 > item.availableStock!) {
        return false;
      }
      item.quantity += 1;
    } else {
      _cartItems.add(
        PosCartLineItem(
          productPublicId: product.id,
          productName: product.name,
          sku: product.sku,
          quantity: 1,
          unit: product.unit,
          unitPriceMinor: product.sellingPriceMinor,
          availableStock: product.availableStock,
          productType: product.productType,
        ),
      );
    }

    notifyListeners();
    return true;
  }

  void updateCartQuantity(String productId, int quantity) {
    final idx = _cartItems.indexWhere((it) => it.productPublicId == productId);
    if (idx < 0) return;

    if (quantity <= 0) {
      _cartItems.removeAt(idx);
    } else {
      final item = _cartItems[idx];
      if (item.productType == 'PHYSICAL' &&
          item.availableStock != null &&
          quantity > item.availableStock!) {
        return;
      }
      item.quantity = quantity;
    }
    notifyListeners();
  }

  void updateCartLineDiscount(String productId, int discountMinor) {
    final idx = _cartItems.indexWhere((it) => it.productPublicId == productId);
    if (idx < 0) return;
    _cartItems[idx].lineDiscountMinor = max(0, discountMinor);
    notifyListeners();
  }

  void removeFromCart(String productId) {
    _cartItems.removeWhere((it) => it.productPublicId == productId);
    notifyListeners();
  }

  void clearCart() {
    _cartItems.clear();
    _orderDiscountMinor = 0;
    _selectedCustomer = null;
    _calculation = null;
    notifyListeners();
  }

  String get _currentUserId => AuthController().currentUser?.id ?? 'default_user';

  // Server API calls
  Future<void> loadProducts(String businessId, {String? query}) async {
    _currentBusinessId = businessId;
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final userId = _currentUserId;

    if (_connectivity.isOnline) {
      try {
        final qs = query != null && query.trim().isNotEmpty ? '?q=${Uri.encodeComponent(query.trim())}' : '';
        final res = await _api.get('/api/v1/businesses/$businessId/pos/products$qs');
        if (res['success'] == true && res['data'] != null) {
          final list = res['data'] as List<dynamic>? ?? [];
          _products = list
              .map((item) => PosProductModel.fromJson(item as Map<String, dynamic>))
              .toList();

          if (query == null || query.trim().isEmpty) {
            await _cache.saveSnapshot(
              userId: userId,
              businessId: businessId,
              dataType: OfflineAccessPolicy.typeProductCatalog,
              recordKey: 'pos_products',
              data: list,
            );
          }
          _isLoading = false;
          notifyListeners();
          return;
        }
      } catch (e) {
        _errorMessage = e.toString();
      }
    }

    // Offline / fallback to cached catalog
    final cached = await _cache.getSnapshot(
      userId: userId,
      businessId: businessId,
      dataType: OfflineAccessPolicy.typeProductCatalog,
      recordKey: 'pos_products',
    );
    if (cached != null) {
      final list = cached as List<dynamic>;
      _products = list
          .map((item) => PosProductModel.fromJson(item as Map<String, dynamic>))
          .toList();
      _errorMessage = null;
    }

    _isLoading = false;
    notifyListeners();
  }

  Future<void> calculateCartPreview(String businessId) async {
    if (_cartItems.isEmpty) {
      _calculation = null;
      notifyListeners();
      return;
    }

    try {
      final payload = {
        'lineItems': _cartItems.map((it) => it.toJson()).toList(),
        'discountMinor': _orderDiscountMinor,
        if (_selectedCustomer != null)
          'customerPublicId': _selectedCustomer!['id'] ?? _selectedCustomer!['publicId'],
      };

      final res = await _api.post(
        '/api/v1/businesses/$businessId/pos/checkout/preview',
        body: payload,
      );

      if (res['success'] == true && res['data'] != null) {
        _calculation = PosCartCalculationResult.fromJson(res['data'] as Map<String, dynamic>);
        notifyListeners();
      }
    } catch (_) {
      // preview error non-blocking
    }
  }

  Future<PosCheckoutResult> checkout(
    String businessId, {
    required String checkoutType,
    int? amountTenderedMinor,
    String? notes,
    String? idempotencyKey,
  }) async {
    // Strictly block financial postings when offline per Section 08 and 21
    if (!_connectivity.isOnlineAndReachable) {
      throw FinancialMutationOfflineException(
        'Internet connection required to complete this financial transaction.',
      );
    }

    final key = idempotencyKey ?? 'mpos-${DateTime.now().millisecondsSinceEpoch}-${Random().nextInt(99999)}';

    final payload = {
      'checkoutType': checkoutType,
      'lineItems': _cartItems.map((it) => it.toJson()).toList(),
      if (_orderDiscountMinor > 0) 'discountMinor': _orderDiscountMinor,
      if (amountTenderedMinor != null) 'amountTenderedMinor': amountTenderedMinor,
      if (_selectedCustomer != null)
        'customerPublicId': _selectedCustomer!['id'] ?? _selectedCustomer!['publicId'],
      if (_terminals.isNotEmpty) 'terminalPublicId': _terminals.first.id,
      if (_activeSession != null) 'sessionPublicId': _activeSession!.id,
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    };

    final headers = {'x-idempotency-key': key};

    final res = await _api.post(
      '/api/v1/businesses/$businessId/pos/checkout',
      body: payload,
      headers: headers,
    );

    if (res['success'] == true && res['data'] != null) {
      final result = PosCheckoutResult.fromJson(res['data'] as Map<String, dynamic>);
      clearCart();
      loadProducts(businessId);
      loadSummary(businessId);
      loadSessionAndTerminals(businessId);
      return result;
    } else {
      final errMsg = res['error']?['message'] ?? 'Checkout failed';
      throw Exception(errMsg);
    }
  }

  Future<void> loadSummary(String businessId) async {
    try {
      final res = await _api.get('/api/v1/businesses/$businessId/pos/summary');
      if (res['success'] == true && res['data'] != null) {
        _summary = PosSummaryModel.fromJson(res['data'] as Map<String, dynamic>);
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<void> loadDailyReport(String businessId, {String? date}) async {
    _isLoading = true;
    notifyListeners();
    try {
      final qs = date != null ? '?date=$date' : '';
      final res = await _api.get('/api/v1/businesses/$businessId/pos/reports/daily$qs');
      if (res['success'] == true && res['data'] != null) {
        _dailyReport = PosDailyReportModel.fromJson(res['data'] as Map<String, dynamic>);
      }
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadTransactions(String businessId, {String? search, String? checkoutType}) async {
    _isLoading = true;
    notifyListeners();
    try {
      final queryParams = <String>[];
      if (search != null && search.trim().isNotEmpty) {
        queryParams.add('search=${Uri.encodeComponent(search.trim())}');
      }
      if (checkoutType != null && checkoutType.isNotEmpty) {
        queryParams.add('checkoutType=$checkoutType');
      }
      final qs = queryParams.isNotEmpty ? '?${queryParams.join('&')}' : '';
      final res = await _api.get('/api/v1/businesses/$businessId/pos/transactions$qs');

      if (res['success'] == true && res['data'] != null) {
        final list = res['data']['transactions'] as List<dynamic>? ?? [];
        _transactions = list
            .map((item) => PosCheckoutResult.fromJson(item as Map<String, dynamic>))
            .toList();
      }
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadSessionAndTerminals(String businessId) async {
    try {
      final termRes = await _api.get('/api/v1/businesses/$businessId/pos/terminals');
      if (termRes['success'] == true && termRes['data'] != null) {
        final list = termRes['data'] as List<dynamic>? ?? [];
        _terminals = list
            .map((item) => PosTerminalModel.fromJson(item as Map<String, dynamic>))
            .toList();
      }

      final sesRes = await _api.get('/api/v1/businesses/$businessId/pos/sessions/active');
      if (sesRes['success'] == true && sesRes['data'] != null) {
        _activeSession = PosSessionModel.fromJson(sesRes['data'] as Map<String, dynamic>);
      } else {
        _activeSession = null;
      }
      notifyListeners();
    } catch (_) {}
  }

  Future<void> openSession(
    String businessId, {
    int? openingCashMinor,
    String? terminalId,
    String? note,
  }) async {
    _isLoading = true;
    notifyListeners();
    try {
      final payload = {
        if (openingCashMinor != null) 'openingCashMinor': openingCashMinor,
        if (terminalId != null) 'terminalPublicId': terminalId,
        if (note != null && note.trim().isNotEmpty) 'openingNote': note.trim(),
      };

      final res = await _api.post('/api/v1/businesses/$businessId/pos/sessions/open', body: payload);
      if (res['success'] == true && res['data'] != null) {
        _activeSession = PosSessionModel.fromJson(res['data'] as Map<String, dynamic>);
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> closeSession(
    String businessId, {
    int? closingCashMinor,
    String? note,
  }) async {
    if (_activeSession == null) return;
    _isLoading = true;
    notifyListeners();
    try {
      final payload = {
        'sessionPublicId': _activeSession!.id,
        if (closingCashMinor != null) 'closingCashMinor': closingCashMinor,
        if (note != null && note.trim().isNotEmpty) 'closingNote': note.trim(),
      };

      final res = await _api.post('/api/v1/businesses/$businessId/pos/sessions/close', body: payload);
      if (res['success'] == true) {
        _activeSession = null;
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}
