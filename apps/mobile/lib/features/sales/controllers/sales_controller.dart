import 'dart:math';
import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../models/sales_models.dart';

class SalesController extends ChangeNotifier {
  static final SalesController _instance = SalesController._internal();
  factory SalesController() => _instance;

  final ApiClient _api = ApiClient();

  SalesSummaryModel? _summary;
  List<SalesInvoiceModel> _invoices = [];
  bool _isLoadingSummary = false;
  bool _isLoadingInvoices = false;
  String? _errorMessage;
  String? _currentBusinessId;

  String _filter = 'ALL'; // 'ALL', 'ISSUED', 'DRAFT', 'UNPAID', 'PARTIALLY_PAID', 'PAID'
  String _searchQuery = '';

  SalesController._internal();

  SalesSummaryModel? get summary => _summary;
  List<SalesInvoiceModel> get invoices => _invoices;
  bool get isLoadingSummary => _isLoadingSummary;
  bool get isLoadingInvoices => _isLoadingInvoices;
  bool get isLoading => _isLoadingSummary || _isLoadingInvoices;
  String? get errorMessage => _errorMessage;
  String get filter => _filter;
  String get searchQuery => _searchQuery;

  List<SalesInvoiceModel> get filteredInvoices {
    return _invoices.where((inv) {
      if (_filter == 'DRAFT' && inv.invoiceStatus != 'DRAFT') return false;
      if (_filter == 'ISSUED' && inv.invoiceStatus != 'ISSUED') return false;
      if (_filter == 'UNPAID' && inv.paymentStatus != 'UNPAID') return false;
      if (_filter == 'PARTIALLY_PAID' && inv.paymentStatus != 'PARTIALLY_PAID') return false;
      if (_filter == 'PAID' && inv.paymentStatus != 'PAID') return false;

      if (_searchQuery.trim().isNotEmpty) {
        final q = _searchQuery.trim().toLowerCase();
        final numMatch = inv.invoiceNumber.toLowerCase().contains(q);
        final custMatch = inv.customerName?.toLowerCase().contains(q) ?? false;
        final descMatch = inv.description?.toLowerCase().contains(q) ?? false;
        if (!numMatch && !custMatch && !descMatch) return false;
      }

      return true;
    }).toList();
  }

  void setFilter(String filter) {
    _filter = filter;
    notifyListeners();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  String _generateIdempotencyKey(String prefix) {
    final rand = Random().nextInt(999999);
    return '$prefix-${DateTime.now().millisecondsSinceEpoch}-$rand';
  }

  Future<void> loadSales(String businessId, {bool refresh = false}) async {
    if (!refresh && _currentBusinessId == businessId && _summary != null && _invoices.isNotEmpty) {
      return;
    }

    _currentBusinessId = businessId;
    _isLoadingSummary = true;
    _isLoadingInvoices = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final summaryFuture = _api.get('/api/v1/businesses/$businessId/sales/summary');
      final invoicesFuture = _api.get('/api/v1/businesses/$businessId/sales/invoices?limit=100');

      final results = await Future.wait([summaryFuture, invoicesFuture]);

      final summaryRes = results[0];
      final invoicesRes = results[1];

      if (summaryRes['success'] == true && summaryRes['data'] != null) {
        _summary = SalesSummaryModel.fromJson(summaryRes['data'] as Map<String, dynamic>);
      }

      if (invoicesRes['success'] == true && invoicesRes['data'] != null) {
        final list = invoicesRes['data']['invoices'] as List<dynamic>? ?? [];
        _invoices = list
            .map((item) => SalesInvoiceModel.fromJson(item as Map<String, dynamic>))
            .toList();
      }
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoadingSummary = false;
      _isLoadingInvoices = false;
      notifyListeners();
    }
  }

  Future<SalesInvoiceModel> createInvoice(
    String businessId, {
    String? customerPublicId,
    required String invoiceDate,
    required String dueDate,
    required String paymentType,
    required List<Map<String, dynamic>> lineItems,
    int? discountMinor,
    String? description,
    bool issueImmediately = false,
  }) async {
    final payload = {
      if (customerPublicId != null && customerPublicId.isNotEmpty)
        'customerPublicId': customerPublicId,
      'invoiceDate': invoiceDate,
      'dueDate': dueDate,
      'paymentType': paymentType,
      'lineItems': lineItems,
      if (discountMinor != null && discountMinor > 0) 'discountMinor': discountMinor,
      if (description != null && description.isNotEmpty) 'description': description,
      'issueImmediately': issueImmediately,
    };

    final res = await _api.post(
      '/api/v1/businesses/$businessId/sales/invoices',
      body: payload,
      headers: {'idempotency-key': _generateIdempotencyKey('sinv')},
    );

    if (res['success'] != true || res['data'] == null) {
      throw Exception(res['error']?['message'] ?? 'Failed to create sales invoice');
    }

    final newInv = SalesInvoiceModel.fromJson(res['data'] as Map<String, dynamic>);
    _invoices.insert(0, newInv);
    loadSales(businessId, refresh: true);
    notifyListeners();
    return newInv;
  }

  Future<SalesInvoiceModel> issueInvoice(String businessId, String invoiceId) async {
    final res = await _api.post(
      '/api/v1/businesses/$businessId/sales/invoices/$invoiceId/issue',
      body: {},
      headers: {'idempotency-key': _generateIdempotencyKey('siss')},
    );

    if (res['success'] != true || res['data'] == null) {
      throw Exception(res['error']?['message'] ?? 'Failed to issue sales invoice');
    }

    final updated = SalesInvoiceModel.fromJson(res['data'] as Map<String, dynamic>);
    final idx = _invoices.indexWhere((inv) => inv.publicId == updated.publicId);
    if (idx != -1) {
      _invoices[idx] = updated;
    }
    loadSales(businessId, refresh: true);
    notifyListeners();
    return updated;
  }

  Future<SalesInvoiceModel> recordPayment(
    String businessId,
    String invoiceId, {
    required int amountMinor,
    required String paymentMethod,
    String? receiptNumber,
    String? description,
    String? paymentDate,
  }) async {
    final payload = {
      'amountMinor': amountMinor,
      'paymentMethod': paymentMethod,
      if (receiptNumber != null && receiptNumber.isNotEmpty) 'receiptNumber': receiptNumber,
      if (description != null && description.isNotEmpty) 'description': description,
      if (paymentDate != null) 'paymentDate': paymentDate,
    };

    final res = await _api.post(
      '/api/v1/businesses/$businessId/sales/invoices/$invoiceId/payments',
      body: payload,
      headers: {'idempotency-key': _generateIdempotencyKey('spay')},
    );

    if (res['success'] != true || res['data'] == null) {
      throw Exception(res['error']?['message'] ?? 'Failed to record payment');
    }

    final updated = SalesInvoiceModel.fromJson(res['data'] as Map<String, dynamic>);
    final idx = _invoices.indexWhere((inv) => inv.publicId == updated.publicId);
    if (idx != -1) {
      _invoices[idx] = updated;
    }
    loadSales(businessId, refresh: true);
    notifyListeners();
    return updated;
  }
}
