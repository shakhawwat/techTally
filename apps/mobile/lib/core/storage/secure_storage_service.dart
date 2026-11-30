import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorageService {
  static final SecureStorageService _instance = SecureStorageService._internal();
  factory SecureStorageService() => _instance;

  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  final Map<String, String> _memoryFallback = {};
  bool useMemoryFallback = true;

  SecureStorageService._internal();

  Future<void> write(String key, String value) async {
    if (useMemoryFallback) {
      _memoryFallback[key] = value;
      return;
    }
    try {
      await _storage.write(key: key, value: value);
    } catch (_) {
      useMemoryFallback = true;
      _memoryFallback[key] = value;
    }
  }

  Future<String?> read(String key) async {
    if (useMemoryFallback) {
      return _memoryFallback[key];
    }
    try {
      return await _storage.read(key: key);
    } catch (_) {
      useMemoryFallback = true;
      return _memoryFallback[key];
    }
  }

  Future<void> delete(String key) async {
    if (useMemoryFallback) {
      _memoryFallback.remove(key);
      return;
    }
    try {
      await _storage.delete(key: key);
    } catch (_) {
      useMemoryFallback = true;
      _memoryFallback.remove(key);
    }
  }

  Future<void> deleteAll() async {
    _memoryFallback.clear();
    if (!useMemoryFallback) {
      try {
        await _storage.deleteAll();
      } catch (_) {
        useMemoryFallback = true;
      }
    }
  }
}
