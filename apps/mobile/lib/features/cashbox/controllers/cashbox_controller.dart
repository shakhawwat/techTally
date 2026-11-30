import 'dart:math';
import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../models/cashbox_models.dart';

class CashboxController extends ChangeNotifier {
  static final CashboxController _instance = CashboxController._internal();
  factory CashboxController() => _instance;

  final ApiClient _api = ApiClient();

  CashboxSummaryModel? _summary;
  List<CashTransactionItemModel> _transactions = [];
  List<ExpenseCategoryModel> _categories = [];
  bool _isLoadingSummary = false;
  bool _isLoadingTransactions = false;
  String? _errorMessage;
  String? _currentBusinessId;
  String _selectedFilter = 'ALL'; // 'ALL', 'INFLOW', 'OUTFLOW'

  CashboxController._internal();

  CashboxSummaryModel? get summary => _summary;
  List<CashTransactionItemModel> get transactions => _transactions;
  List<ExpenseCategoryModel> get categories => _categories;
  bool get isLoadingSummary => _isLoadingSummary;
  bool get isLoadingTransactions => _isLoadingTransactions;
  bool get isLoading => _isLoadingSummary || _isLoadingTransactions;
  String? get errorMessage => _errorMessage;
  String get selectedFilter => _selectedFilter;

  List<CashTransactionItemModel> get filteredTransactions {
    if (_selectedFilter == 'INFLOW') {
      return _transactions.where((t) => t.isInflow).toList();
    }
    if (_selectedFilter == 'OUTFLOW') {
      return _transactions.where((t) => !t.isInflow).toList();
    }
    return _transactions;
  }

  void setFilter(String filter) {
    _selectedFilter = filter;
    notifyListeners();
  }

  String _generateIdempotencyKey(String prefix) {
    final rand = Random().nextInt(999999);
    return '$prefix-${DateTime.now().millisecondsSinceEpoch}-$rand';
  }

  Future<void> loadCashboxData(String businessId, {bool force = false}) async {
    if (!force && _currentBusinessId == businessId && _summary != null) {
      return;
    }

    _currentBusinessId = businessId;
    _isLoadingSummary = true;
    _isLoadingTransactions = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final summaryFuture = _api.get('/api/v1/businesses/$businessId/cashbox/summary');
      final txFuture = _api.get('/api/v1/businesses/$businessId/cashbox/transactions');
      final catFuture = _api.get('/api/v1/businesses/$businessId/cashbox/categories');

      final results = await Future.wait([summaryFuture, txFuture, catFuture]);

      final summaryRes = results[0];
      if (summaryRes['success'] == true && summaryRes['data'] != null) {
        _summary = CashboxSummaryModel.fromJson(summaryRes['data']);
      }

      final txRes = results[1];
      if (txRes['success'] == true && txRes['data'] != null) {
        final items = txRes['data']['items'] as List<dynamic>? ?? [];
        _transactions = items.map((i) => CashTransactionItemModel.fromJson(i)).toList();
      }

      final catRes = results[2];
      if (catRes['success'] == true && catRes['data'] != null) {
        final cats = catRes['data']['categories'] as List<dynamic>? ?? [];
        _categories = cats.map((c) => ExpenseCategoryModel.fromJson(c)).toList();
      }

      _errorMessage = null;
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoadingSummary = false;
      _isLoadingTransactions = false;
      notifyListeners();
    }
  }

  Future<bool> recordIncome({
    required int amountPoisha,
    required String description,
    String? payerName,
    String? receiptNumber,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final ikey = _generateIdempotencyKey('csh-in');
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/income', body: {
          'amountPoisha': amountPoisha,
          'description': description,
          'payerName': payerName,
          'receiptNumber': receiptNumber,
          'idempotencyKey': ikey,
        }, headers: {'x-idempotency-key': ikey},
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> recordExpense({
    required int amountPoisha,
    required String description,
    String? categoryCode,
    String? payeeName,
    String? receiptNumber,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final ikey = _generateIdempotencyKey('csh-exp');
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/expenses', body: {
          'amountPoisha': amountPoisha,
          'description': description,
          'categoryCode': categoryCode ?? 'SNACKS',
          'payeeName': payeeName,
          'receiptNumber': receiptNumber,
          'idempotencyKey': ikey,
        }, headers: {'x-idempotency-key': ikey},
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> recordOwnerDeposit({
    required int amountPoisha,
    required String description,
    String? referenceNumber,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final ikey = _generateIdempotencyKey('csh-dep');
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/capital/deposit', body: {
          'amountPoisha': amountPoisha,
          'description': description,
          'referenceNumber': referenceNumber,
          'idempotencyKey': ikey,
        }, headers: {'x-idempotency-key': ikey},
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> recordOwnerWithdrawal({
    required int amountPoisha,
    required String description,
    String? referenceNumber,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final ikey = _generateIdempotencyKey('csh-wdr');
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/capital/withdraw', body: {
          'amountPoisha': amountPoisha,
          'description': description,
          'referenceNumber': referenceNumber,
          'idempotencyKey': ikey,
        }, headers: {'x-idempotency-key': ikey},
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> recordTransfer({
    required String direction,
    required int amountPoisha,
    required String description,
    String? referenceNumber,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final ikey = _generateIdempotencyKey('csh-trf');
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/transfers', body: {
          'direction': direction,
          'amountPoisha': amountPoisha,
          'description': description,
          'referenceNumber': referenceNumber,
          'idempotencyKey': ikey,
        }, headers: {'x-idempotency-key': ikey},
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> openSession({
    required int openingCountedPoisha,
    String? openingNotes,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/sessions/open', body: {
          'openingCountedPoisha': openingCountedPoisha,
          'openingNotes': openingNotes,
        },
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> closeSession({
    required String sessionId,
    required int closingCountedPoisha,
    String? closingNotes,
    String? reconciliationNotes,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final res = await _api.post('/api/v1/businesses/$_currentBusinessId/cashbox/sessions/$sessionId/close', body: {
          'closingCountedPoisha': closingCountedPoisha,
          'closingNotes': closingNotes,
          'reconciliationNotes': reconciliationNotes,
        },
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> reverseTransaction({
    required String voucherId,
    required String reason,
  }) async {
    if (_currentBusinessId == null) return false;

    try {
      final ikey = _generateIdempotencyKey('csh-rev');
      final res = await _api.post(
        '/api/v1/businesses/$_currentBusinessId/cashbox/vouchers/$voucherId/reverse',
        body: {
          'reason': reason,
          'idempotencyKey': ikey,
        },
        headers: {'x-idempotency-key': ikey},
      );

      if (res['success'] == true) {
        await loadCashboxData(_currentBusinessId!, force: true);
        return true;
      }
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }
}
