import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../models/report_models.dart';

class ReportsController extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();

  bool _isLoading = false;
  bool _isRefreshing = false;
  String? _errorMessage;

  String _selectedPreset = 'THIS_MONTH';
  int _selectedTabIndex = 0;

  OwnerDashboardSummary? _dashboard;
  ReportReconciliationResult? _reconciliation;
  ProfitLossStatement? _profitLoss;
  BalanceSheetStatement? _balanceSheet;
  CashMovementReport? _cashFlow;
  CustomerReceivablesReport? _receivables;
  SupplierPayablesReport? _payables;
  TrialBalancePublic? _trialBalance;

  // Getters
  bool get isLoading => _isLoading;
  bool get isRefreshing => _isRefreshing;
  String? get errorMessage => _errorMessage;
  String get selectedPreset => _selectedPreset;
  int get selectedTabIndex => _selectedTabIndex;

  OwnerDashboardSummary? get dashboard => _dashboard;
  ReportReconciliationResult? get reconciliation => _reconciliation;
  ProfitLossStatement? get profitLoss => _profitLoss;
  BalanceSheetStatement? get balanceSheet => _balanceSheet;
  CashMovementReport? get cashFlow => _cashFlow;
  CustomerReceivablesReport? get receivables => _receivables;
  SupplierPayablesReport? get payables => _payables;
  TrialBalancePublic? get trialBalance => _trialBalance;

  Future<void> setPreset(String businessId, String preset) async {
    if (_selectedPreset == preset) return;
    _selectedPreset = preset;
    notifyListeners();
    await loadActiveTabReport(businessId);
  }

  void setTabIndex(String businessId, int index) {
    if (_selectedTabIndex == index) return;
    _selectedTabIndex = index;
    notifyListeners();
    loadActiveTabReport(businessId);
  }

  Future<void> loadDashboard(String businessId, {bool isRefresh = false}) async {
    if (isRefresh) {
      _isRefreshing = true;
    } else {
      _isLoading = true;
    }
    _errorMessage = null;
    notifyListeners();

    try {
      final dashFuture = _apiClient.get(
        '/api/v1/businesses/$businessId/reports/dashboard',
      );
      final reconFuture = _apiClient.get(
        '/api/v1/businesses/$businessId/reports/reconciliation?preset=$_selectedPreset',
      );

      final results = await Future.wait([dashFuture, reconFuture]);
      final dashRes = results[0];
      final reconRes = results[1];

      if (dashRes['success'] == true && dashRes['data'] != null) {
        _dashboard = OwnerDashboardSummary.fromJson(dashRes['data'] as Map<String, dynamic>);
      }
      if (reconRes['success'] == true && reconRes['data'] != null) {
        _reconciliation = ReportReconciliationResult.fromJson(reconRes['data'] as Map<String, dynamic>);
      }

      await _loadCurrentSubTab(businessId);
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      _isRefreshing = false;
      notifyListeners();
    }
  }

  Future<void> loadActiveTabReport(String businessId) async {
    try {
      final reconRes = await _apiClient.get(
        '/api/v1/businesses/$businessId/reports/reconciliation?preset=$_selectedPreset',
      );
      if (reconRes['success'] == true && reconRes['data'] != null) {
        _reconciliation = ReportReconciliationResult.fromJson(reconRes['data'] as Map<String, dynamic>);
      }

      await _loadCurrentSubTab(businessId);
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
    }
  }

  Future<void> _loadCurrentSubTab(String businessId) async {
    switch (_selectedTabIndex) {
      case 1: // Profit & Loss
        final res = await _apiClient.get(
          '/api/v1/businesses/$businessId/reports/profit-loss?preset=$_selectedPreset',
        );
        if (res['success'] == true && res['data'] != null) {
          _profitLoss = ProfitLossStatement.fromJson(res['data'] as Map<String, dynamic>);
        }
        break;
      case 2: // Balance Sheet
        final res = await _apiClient.get(
          '/api/v1/businesses/$businessId/reports/balance-sheet?preset=$_selectedPreset',
        );
        if (res['success'] == true && res['data'] != null) {
          _balanceSheet = BalanceSheetStatement.fromJson(res['data'] as Map<String, dynamic>);
        }
        break;
      case 3: // Cash Flow
        final res = await _apiClient.get(
          '/api/v1/businesses/$businessId/reports/cash-flow?preset=$_selectedPreset',
        );
        if (res['success'] == true && res['data'] != null) {
          _cashFlow = CashMovementReport.fromJson(res['data'] as Map<String, dynamic>);
        }
        break;
      case 4: // Aging (Receivables & Payables)
        final recResFuture = _apiClient.get(
          '/api/v1/businesses/$businessId/reports/receivables?preset=$_selectedPreset',
        );
        final payResFuture = _apiClient.get(
          '/api/v1/businesses/$businessId/reports/payables?preset=$_selectedPreset',
        );
        final results = await Future.wait([recResFuture, payResFuture]);
        if (results[0]['success'] == true && results[0]['data'] != null) {
          _receivables = CustomerReceivablesReport.fromJson(results[0]['data'] as Map<String, dynamic>);
        }
        if (results[1]['success'] == true && results[1]['data'] != null) {
          _payables = SupplierPayablesReport.fromJson(results[1]['data'] as Map<String, dynamic>);
        }
        break;
      case 5: // Trial Balance
        final res = await _apiClient.get(
          '/api/v1/businesses/$businessId/reports/trial-balance?preset=$_selectedPreset',
        );
        if (res['success'] == true && res['data'] != null) {
          _trialBalance = TrialBalancePublic.fromJson(res['data'] as Map<String, dynamic>);
        }
        break;
      default:
        // Overview tab
        break;
    }
  }
}
