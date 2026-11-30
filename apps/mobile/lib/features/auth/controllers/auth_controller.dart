import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../../../core/offline/cache_encryption_service.dart';
import '../../../core/storage/secure_storage_service.dart';
import '../models/user_model.dart';

enum AuthStatus { initial, loading, authenticated, unauthenticated }

class AuthController extends ChangeNotifier {
  static final AuthController _instance = AuthController._internal();
  factory AuthController() => _instance;

  final ApiClient _api = ApiClient();
  final SecureStorageService _storage = SecureStorageService();

  AuthStatus _status = AuthStatus.initial;
  UserModel? _currentUser;
  String? _errorMessage;

  AuthController._internal() {
    _api.onSessionExpired = () {
      _currentUser = null;
      _status = AuthStatus.unauthenticated;
      notifyListeners();
    };
  }

  AuthStatus get status => _status;
  bool get isAuthenticated => _status == AuthStatus.authenticated;
  bool get isLoading => _status == AuthStatus.loading;
  UserModel? get currentUser => _currentUser;
  String? get errorMessage => _errorMessage;

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  Future<void> checkAuthStatus() async {
    _status = AuthStatus.loading;
    notifyListeners();

    try {
      final savedRefreshToken = await _storage.read('refresh_token');
      if (savedRefreshToken == null || savedRefreshToken.isEmpty) {
        _status = AuthStatus.unauthenticated;
        notifyListeners();
        return;
      }

      // Restore session by requesting a refreshed access token
      final refreshRes = await _api.post(
        '/auth/refresh',
        body: {'refreshToken': savedRefreshToken},
        authenticated: false,
      );

      final data = refreshRes['data'] as Map<String, dynamic>? ?? {};
      final accessToken = data['accessToken'] as String?;
      final newRefreshToken = data['refreshToken'] as String?;

      if (accessToken != null) {
        _api.setAccessToken(accessToken);
        if (newRefreshToken != null) {
          await _storage.write('refresh_token', newRefreshToken);
        }

        // Fetch current user details
        final meRes = await _api.get('/me');
        final userData = meRes['data'] as Map<String, dynamic>? ?? {};
        _currentUser = UserModel.fromJson(userData);
        _status = AuthStatus.authenticated;
        _errorMessage = null;
        notifyListeners();
        return;
      }

      _status = AuthStatus.unauthenticated;
      notifyListeners();
    } catch (_) {
      _currentUser = null;
      _api.setAccessToken(null);
      await _storage.delete('refresh_token');
      _status = AuthStatus.unauthenticated;
      notifyListeners();
    }
  }

  Future<bool> login(String email, String password) async {
    _status = AuthStatus.loading;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.post(
        '/auth/login',
        body: {'email': email.trim(), 'password': password},
        authenticated: false,
      );

      final data = res['data'] as Map<String, dynamic>;
      final userJson = data['user'] as Map<String, dynamic>;
      final accessToken = data['accessToken'] as String;
      final refreshToken = data['refreshToken'] as String;

      _api.setAccessToken(accessToken);
      await _storage.write('refresh_token', refreshToken);

      _currentUser = UserModel.fromJson(userJson);
      _status = AuthStatus.authenticated;
      _errorMessage = null;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _status = AuthStatus.unauthenticated;
      _errorMessage = e.message;
      notifyListeners();
      return false;
    } catch (e) {
      _status = AuthStatus.unauthenticated;
      _errorMessage = 'An unexpected error occurred. Please try again.';
      notifyListeners();
      return false;
    }
  }

  Future<bool> register({
    required String fullName,
    required String email,
    required String password,
    String preferredLanguage = 'bn',
  }) async {
    _status = AuthStatus.loading;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.post(
        '/auth/register',
        body: {
          'fullName': fullName.trim(),
          'email': email.trim(),
          'password': password,
          'preferredLanguage': preferredLanguage,
        },
        authenticated: false,
      );

      final data = res['data'] as Map<String, dynamic>;
      final userJson = data['user'] as Map<String, dynamic>;
      final accessToken = data['accessToken'] as String;
      final refreshToken = data['refreshToken'] as String;

      _api.setAccessToken(accessToken);
      await _storage.write('refresh_token', refreshToken);

      _currentUser = UserModel.fromJson(userJson);
      _status = AuthStatus.authenticated;
      _errorMessage = null;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _status = AuthStatus.unauthenticated;
      _errorMessage = e.message;
      notifyListeners();
      return false;
    } catch (e) {
      _status = AuthStatus.unauthenticated;
      _errorMessage = 'An unexpected error occurred. Please try again.';
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    CacheEncryptionService().clearMemoryKey();
    final refreshToken = await _storage.read('refresh_token');
    try {
      await _api.post('/auth/logout', body: {'refreshToken': refreshToken});
    } catch (_) {
      // Best-effort logout
    }

    _currentUser = null;
    _api.setAccessToken(null);
    _api.setActiveBusinessId(null);
    await _storage.delete('refresh_token');
    await _storage.delete('active_business_id');
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  Future<void> logoutAll() async {
    CacheEncryptionService().clearMemoryKey();
    try {
      await _api.post('/auth/logout-all');
    } catch (_) {
      // Best-effort logout
    }

    _currentUser = null;
    _api.setAccessToken(null);
    _api.setActiveBusinessId(null);
    await _storage.delete('refresh_token');
    await _storage.delete('active_business_id');
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }
}
