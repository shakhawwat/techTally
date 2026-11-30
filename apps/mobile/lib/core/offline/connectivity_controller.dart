import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../network/api_config.dart';
import 'offline_types.dart';

class ConnectivityController extends ChangeNotifier {
  static final ConnectivityController _instance = ConnectivityController._internal();
  factory ConnectivityController() => _instance;

  ConnectivityStatus _status = ConnectivityStatus.online;
  DateTime? _lastCheckedAt;
  DateTime? _lastSuccessfulPingAt;
  int _consecutiveFailures = 0;
  bool _manualOfflineSimulation = false;
  http.Client _client = http.Client();

  ConnectivityController._internal();

  @visibleForTesting
  set client(http.Client mockClient) => _client = mockClient;

  ConnectivityStatus get status => _manualOfflineSimulation ? ConnectivityStatus.offline : _status;
  bool get isOnline => status == ConnectivityStatus.online;
  bool get isOffline => status == ConnectivityStatus.offline;
  bool get isBackendUnavailable => status == ConnectivityStatus.backendUnavailable;
  bool get isAuthRequired => status == ConnectivityStatus.authRequired;
  bool get isOnlineAndReachable => isOnline && !_manualOfflineSimulation;

  DateTime? get lastCheckedAt => _lastCheckedAt;
  DateTime? get lastSuccessfulPingAt => _lastSuccessfulPingAt;

  void simulateStatus(ConnectivityStatus newStatus) {
    _manualOfflineSimulation = (newStatus == ConnectivityStatus.offline);
    _status = newStatus;
    notifyListeners();
  }

  void setOffline(bool offline) {
    _manualOfflineSimulation = offline;
    _status = offline ? ConnectivityStatus.offline : ConnectivityStatus.online;
    notifyListeners();
  }

  Future<ConnectivityStatus> checkReachability() async {
    if (_manualOfflineSimulation) {
      return ConnectivityStatus.offline;
    }

    _lastCheckedAt = DateTime.now();

    try {
      final uri = Uri.parse('${ApiConfig.baseUrl}/health');
      final res = await _client.get(uri).timeout(const Duration(seconds: 3));

      if (res.statusCode >= 200 && res.statusCode < 300) {
        _status = ConnectivityStatus.online;
        _consecutiveFailures = 0;
        _lastSuccessfulPingAt = DateTime.now();
      } else if (res.statusCode == 401 || res.statusCode == 403) {
        _status = ConnectivityStatus.authRequired;
      } else {
        _consecutiveFailures++;
        _status = _consecutiveFailures >= 2
            ? ConnectivityStatus.backendUnavailable
            : ConnectivityStatus.offline;
      }
    } catch (_) {
      _consecutiveFailures++;
      _status = _consecutiveFailures >= 2
          ? ConnectivityStatus.backendUnavailable
          : ConnectivityStatus.offline;
    }

    notifyListeners();
    return _status;
  }
}
