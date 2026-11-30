import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';
import '../storage/secure_storage_service.dart';

class ApiException implements Exception {
  final int statusCode;
  final String code;
  final String message;
  final dynamic details;

  ApiException({
    required this.statusCode,
    required this.code,
    required this.message,
    this.details,
  });

  @override
  String toString() => 'ApiException($statusCode, $code): $message';
}

class ApiClient {
  static final ApiClient _instance = ApiClient._internal();
  factory ApiClient() => _instance;

  final http.Client _httpClient = http.Client();
  final SecureStorageService _storage = SecureStorageService();

  String? _accessToken;
  String? _activeBusinessId;
  Completer<bool>? _refreshCompleter;

  VoidCallback? onSessionExpired;

  ApiClient._internal();

  void setAccessToken(String? token) {
    _accessToken = token;
  }

  void setActiveBusinessId(String? businessId) {
    _activeBusinessId = businessId;
  }

  String? get accessToken => _accessToken;
  String? get activeBusinessId => _activeBusinessId;

  Map<String, String> _buildHeaders({bool authenticated = true, Map<String, String>? extraHeaders}) {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (authenticated && _accessToken != null) {
      headers['Authorization'] = 'Bearer $_accessToken';
    }

    if (_activeBusinessId != null) {
      headers['x-business-id'] = _activeBusinessId!;
    }

    if (extraHeaders != null) {
      headers.addAll(extraHeaders);
    }

    return headers;
  }

  Future<Map<String, dynamic>> get(String path, {bool authenticated = true, Map<String, String>? headers}) async {
    return _sendWithRetry(() async {
      final uri = Uri.parse('${ApiConfig.baseUrl}$path');
      return await _httpClient.get(uri, headers: _buildHeaders(authenticated: authenticated, extraHeaders: headers));
    }, authenticated: authenticated);
  }

  Future<Map<String, dynamic>> post(
    String path, {
    Map<String, dynamic>? body,
    bool authenticated = true,
    Map<String, String>? headers,
  }) async {
    return _sendWithRetry(() async {
      final uri = Uri.parse('${ApiConfig.baseUrl}$path');
      return await _httpClient.post(
        uri,
        headers: _buildHeaders(authenticated: authenticated, extraHeaders: headers),
        body: body != null ? jsonEncode(body) : null,
      );
    }, authenticated: authenticated);
  }

  Future<Map<String, dynamic>> patch(
    String path, {
    Map<String, dynamic>? body,
    bool authenticated = true,
    Map<String, String>? headers,
  }) async {
    return _sendWithRetry(() async {
      final uri = Uri.parse('${ApiConfig.baseUrl}$path');
      return await _httpClient.patch(
        uri,
        headers: _buildHeaders(authenticated: authenticated, extraHeaders: headers),
        body: body != null ? jsonEncode(body) : null,
      );
    }, authenticated: authenticated);
  }

  Future<Map<String, dynamic>> delete(
    String path, {
    bool authenticated = true,
    Map<String, String>? headers,
  }) async {
    return _sendWithRetry(() async {
      final uri = Uri.parse('${ApiConfig.baseUrl}$path');
      return await _httpClient.delete(
        uri,
        headers: _buildHeaders(authenticated: authenticated, extraHeaders: headers),
      );
    }, authenticated: authenticated);
  }

  Future<Map<String, dynamic>> _sendWithRetry(
    Future<http.Response> Function() requestFn, {
    required bool authenticated,
  }) async {
    http.Response response;
    try {
      response = await requestFn();
    } catch (e) {
      throw ApiException(
        statusCode: 0,
        code: 'NETWORK_ERROR',
        message: 'Could not connect to the server. Please check your network connection.',
      );
    }

    // Handle token expiration & refresh coordination
    if (response.statusCode == 401 && authenticated) {
      final refreshed = await _coordinateTokenRefresh();
      if (refreshed) {
        // Retry the original request once with new access token
        try {
          response = await requestFn();
        } catch (e) {
          throw ApiException(
            statusCode: 0,
            code: 'NETWORK_ERROR',
            message: 'Network error during retried request.',
          );
        }
      } else {
        _accessToken = null;
        await _storage.delete('refresh_token');
        onSessionExpired?.call();
        _parseAndThrowError(response);
      }
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (response.body.isEmpty) return {};
      return jsonDecode(response.body) as Map<String, dynamic>;
    }

    _parseAndThrowError(response);
    return {};
  }

  void _parseAndThrowError(http.Response response) {
    try {
      final decoded = jsonDecode(response.body) as Map<String, dynamic>;
      final err = decoded['error'] as Map<String, dynamic>?;
      throw ApiException(
        statusCode: response.statusCode,
        code: err?['code']?.toString() ?? 'ERROR_${response.statusCode}',
        message: err?['message']?.toString() ?? 'Request failed with status ${response.statusCode}',
        details: err?['details'],
      );
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(
        statusCode: response.statusCode,
        code: 'HTTP_${response.statusCode}',
        message: 'Request failed with status ${response.statusCode}',
      );
    }
  }

  /// Single-flight refresh lock to avoid concurrent refresh token rotation collisions
  Future<bool> _coordinateTokenRefresh() async {
    if (_refreshCompleter != null) {
      return _refreshCompleter!.future;
    }

    _refreshCompleter = Completer<bool>();

    try {
      final savedRefreshToken = await _storage.read('refresh_token');
      if (savedRefreshToken == null || savedRefreshToken.isEmpty) {
        _refreshCompleter!.complete(false);
        return false;
      }

      final uri = Uri.parse('${ApiConfig.baseUrl}/auth/refresh');
      final res = await _httpClient.post(
        uri,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'refreshToken': savedRefreshToken}),
      );

      if (res.statusCode == 200) {
        final data = jsonDecode(res.body)['data'] as Map<String, dynamic>;
        _accessToken = data['accessToken'] as String?;
        final newRefreshToken = data['refreshToken'] as String?;
        if (newRefreshToken != null) {
          await _storage.write('refresh_token', newRefreshToken);
        }
        _refreshCompleter!.complete(true);
        return true;
      } else {
        _refreshCompleter!.complete(false);
        return false;
      }
    } catch (_) {
      _refreshCompleter!.complete(false);
      return false;
    } finally {
      _refreshCompleter = null;
    }
  }
}

typedef VoidCallback = void Function();
