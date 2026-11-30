import 'dart:math';
import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../models/contact_model.dart';
import '../models/khata_transaction_model.dart';

class KhataController extends ChangeNotifier {
  static final KhataController _instance = KhataController._internal();
  factory KhataController() => _instance;

  final ApiClient _api = ApiClient();

  KhataDashboardSummaryModel? _summary;
  List<ContactModel> _contacts = [];
  bool _isLoadingSummary = false;
  bool _isLoadingContacts = false;
  String? _errorMessage;
  String _selectedFilter = 'ALL'; // 'ALL', 'CUSTOMER', 'SUPPLIER'
  String _searchQuery = '';
  String? _currentBusinessId;

  KhataController._internal();

  KhataDashboardSummaryModel? get summary => _summary;
  List<ContactModel> get contacts => _contacts;
  bool get isLoadingSummary => _isLoadingSummary;
  bool get isLoadingContacts => _isLoadingContacts;
  bool get isLoading => _isLoadingSummary || _isLoadingContacts;
  String? get errorMessage => _errorMessage;
  String get selectedFilter => _selectedFilter;
  String get searchQuery => _searchQuery;

  List<ContactModel> get filteredContacts {
    return _contacts.where((c) {
      if (c.isArchived) return false;

      // Filter by type
      if (_selectedFilter == 'CUSTOMER' && !c.isCustomer) return false;
      if (_selectedFilter == 'SUPPLIER' && !c.isSupplier) return false;

      // Search by name or phone
      if (_searchQuery.isNotEmpty) {
        final q = _searchQuery.toLowerCase();
        final nameMatches = c.name.toLowerCase().contains(q);
        final phoneMatches = c.phone?.toLowerCase().contains(q) ?? false;
        if (!nameMatches && !phoneMatches) return false;
      }

      return true;
    }).toList();
  }

  void setFilter(String filter) {
    _selectedFilter = filter;
    notifyListeners();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  /// Generates a clean cryptographically-random client idempotency key
  String generateIdempotencyKey(String prefix) {
    final rand = Random.secure();
    final bytes = List<int>.generate(8, (_) => rand.nextInt(256));
    final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
    return '$prefix-${DateTime.now().millisecondsSinceEpoch}-$hex';
  }

  /// Tenant switching hook: Clears memory when active business changes
  void onBusinessSwitched(String newBusinessId) {
    if (_currentBusinessId != newBusinessId) {
      _currentBusinessId = newBusinessId;
      _summary = null;
      _contacts = [];
      _errorMessage = null;
      _selectedFilter = 'ALL';
      _searchQuery = '';
      notifyListeners();
    }
  }

  Future<void> fetchSummary({bool silent = false}) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) return;

    if (!silent) {
      _isLoadingSummary = true;
      _errorMessage = null;
      notifyListeners();
    }

    try {
      final res = await _api.get('/businesses/$businessId/khata/summary');
      if (res['success'] == true && res['data'] != null) {
        _summary = KhataDashboardSummaryModel.fromJson(res['data'] as Map<String, dynamic>);
      }
    } on ApiException catch (e) {
      _errorMessage = e.message;
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoadingSummary = false;
      notifyListeners();
    }
  }

  Future<void> fetchContacts({bool silent = false}) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) return;

    if (!silent) {
      _isLoadingContacts = true;
      _errorMessage = null;
      notifyListeners();
    }

    try {
      final res = await _api.get('/businesses/$businessId/contacts?limit=100');
      if (res['success'] == true && res['data'] != null) {
        final list = res['data'] as List<dynamic>;
        _contacts = list.map((c) => ContactModel.fromJson(c as Map<String, dynamic>)).toList();
      }
    } on ApiException catch (e) {
      _errorMessage = e.message;
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoadingContacts = false;
      notifyListeners();
    }
  }

  Future<void> refreshAll() async {
    await Future.wait([
      fetchSummary(silent: true),
      fetchContacts(silent: true),
    ]);
  }

  Future<ContactModel?> createContact({
    required String name,
    required String contactType,
    String? phone,
    String? email,
    String? address,
    int? creditLimitMinor,
    String? notes,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final body = <String, dynamic>{
      'name': name,
      'contactType': contactType,
      if (phone != null && phone.isNotEmpty) 'phone': phone,
      if (email != null && email.isNotEmpty) 'email': email,
      if (address != null && address.isNotEmpty) 'address': address,
      if (creditLimitMinor != null && creditLimitMinor > 0) 'creditLimitMinor': creditLimitMinor,
      if (notes != null && notes.isNotEmpty) 'notes': notes,
    };

    final res = await _api.post('/businesses/$businessId/contacts', body: body);
    if (res['success'] == true && res['data'] != null) {
      final newContact = ContactModel.fromJson(res['data'] as Map<String, dynamic>);
      await refreshAll();
      return newContact;
    }
    return null;
  }

  Future<ContactModel?> updateContact({
    required String contactId,
    String? name,
    String? phone,
    String? email,
    String? address,
    int? creditLimitMinor,
    String? notes,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final body = <String, dynamic>{
      if (name != null) 'name': name,
      if (phone != null) 'phone': phone,
      if (email != null) 'email': email,
      if (address != null) 'address': address,
      if (creditLimitMinor != null) 'creditLimitMinor': creditLimitMinor,
      if (notes != null) 'notes': notes,
    };

    final res = await _api.patch('/businesses/$businessId/contacts/$contactId', body: body);
    if (res['success'] == true && res['data'] != null) {
      final updated = ContactModel.fromJson(res['data'] as Map<String, dynamic>);
      await refreshAll();
      return updated;
    }
    return null;
  }

  Future<bool> archiveContact(String contactId) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final res = await _api.delete('/businesses/$businessId/contacts/$contactId');
    if (res['success'] == true) {
      await refreshAll();
      return true;
    }
    return false;
  }

  Future<ContactBalanceModel?> getContactBalance(String contactId) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final res = await _api.get('/businesses/$businessId/contacts/$contactId/balance');
    if (res['success'] == true && res['data'] != null) {
      return ContactBalanceModel.fromJson(res['data'] as Map<String, dynamic>);
    }
    return null;
  }

  Future<ContactStatementModel?> getContactStatement(String contactId, {DateTime? fromDate, DateTime? toDate}) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    var query = '';
    final params = <String>[];
    if (fromDate != null) params.add('fromDate=${fromDate.toIso8601String()}');
    if (toDate != null) params.add('toDate=${toDate.toIso8601String()}');
    if (params.isNotEmpty) query = '?${params.join('&')}';

    final res = await _api.get('/businesses/$businessId/contacts/$contactId/statement$query');
    if (res['success'] == true && res['data'] != null) {
      return ContactStatementModel.fromJson(res['data'] as Map<String, dynamic>);
    }
    return null;
  }

  Future<Map<String, dynamic>> recordCreditSale({
    required String contactId,
    required int amountMinor,
    DateTime? date,
    String? reference,
    String? description,
    String? idempotencyKey,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final ikey = idempotencyKey ?? generateIdempotencyKey('sale');
    final body = <String, dynamic>{
      'contactId': contactId,
      'amountMinor': amountMinor,
      'idempotencyKey': ikey,
      if (date != null) 'date': date.toIso8601String(),
      if (reference != null && reference.isNotEmpty) 'reference': reference,
      if (description != null && description.isNotEmpty) 'description': description,
    };

    final headers = {'x-idempotency-key': ikey};
    final res = await _api.post('/businesses/$businessId/khata/credit-sales', body: body, headers: headers);
    await refreshAll();
    return res;
  }

  Future<Map<String, dynamic>> recordCustomerCollection({
    required String contactId,
    required int amountMinor,
    String paymentMethod = 'CASH',
    DateTime? date,
    String? reference,
    String? description,
    String? idempotencyKey,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final ikey = idempotencyKey ?? generateIdempotencyKey('coll');
    final body = <String, dynamic>{
      'contactId': contactId,
      'amountMinor': amountMinor,
      'paymentMethod': paymentMethod,
      'idempotencyKey': ikey,
      if (date != null) 'date': date.toIso8601String(),
      if (reference != null && reference.isNotEmpty) 'reference': reference,
      if (description != null && description.isNotEmpty) 'description': description,
    };

    final headers = {'x-idempotency-key': ikey};
    final res = await _api.post('/businesses/$businessId/khata/collections', body: body, headers: headers);
    await refreshAll();
    return res;
  }

  Future<Map<String, dynamic>> recordCreditPurchase({
    required String contactId,
    required int amountMinor,
    DateTime? date,
    String? reference,
    String? description,
    String? idempotencyKey,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final ikey = idempotencyKey ?? generateIdempotencyKey('purc');
    final body = <String, dynamic>{
      'contactId': contactId,
      'amountMinor': amountMinor,
      'idempotencyKey': ikey,
      if (date != null) 'date': date.toIso8601String(),
      if (reference != null && reference.isNotEmpty) 'reference': reference,
      if (description != null && description.isNotEmpty) 'description': description,
    };

    final headers = {'x-idempotency-key': ikey};
    final res = await _api.post('/businesses/$businessId/khata/credit-purchases', body: body, headers: headers);
    await refreshAll();
    return res;
  }

  Future<Map<String, dynamic>> recordSupplierPayment({
    required String contactId,
    required int amountMinor,
    String paymentMethod = 'CASH',
    DateTime? date,
    String? reference,
    String? description,
    String? idempotencyKey,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final ikey = idempotencyKey ?? generateIdempotencyKey('spay');
    final body = <String, dynamic>{
      'contactId': contactId,
      'amountMinor': amountMinor,
      'paymentMethod': paymentMethod,
      'idempotencyKey': ikey,
      if (date != null) 'date': date.toIso8601String(),
      if (reference != null && reference.isNotEmpty) 'reference': reference,
      if (description != null && description.isNotEmpty) 'description': description,
    };

    final headers = {'x-idempotency-key': ikey};
    final res = await _api.post('/businesses/$businessId/khata/supplier-payments', body: body, headers: headers);
    await refreshAll();
    return res;
  }

  Future<Map<String, dynamic>> recordOpeningBalance({
    required String contactId,
    required String balanceType, // 'RECEIVABLE' or 'PAYABLE'
    required int amountMinor,
    DateTime? date,
    String? notes,
    String? idempotencyKey,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final ikey = idempotencyKey ?? generateIdempotencyKey('opbal');
    final body = <String, dynamic>{
      'contactId': contactId,
      'balanceType': balanceType,
      'amountMinor': amountMinor,
      'idempotencyKey': ikey,
      if (date != null) 'date': date.toIso8601String(),
      if (notes != null && notes.isNotEmpty) 'notes': notes,
    };

    final headers = {'x-idempotency-key': ikey};
    final res = await _api.post('/businesses/$businessId/khata/opening-balances', body: body, headers: headers);
    await refreshAll();
    return res;
  }

  Future<Map<String, dynamic>> reverseTransaction({
    required String transactionId,
    required String reason,
    String? idempotencyKey,
  }) async {
    final businessId = _api.activeBusinessId;
    if (businessId == null) throw Exception('No active business selected');

    final ikey = idempotencyKey ?? generateIdempotencyKey('rev');
    final body = <String, dynamic>{
      'transactionId': transactionId,
      'reason': reason,
      'idempotencyKey': ikey,
    };

    final headers = {'x-idempotency-key': ikey};
    final res = await _api.post('/businesses/$businessId/khata/reversals', body: body, headers: headers);
    await refreshAll();
    return res;
  }
}
