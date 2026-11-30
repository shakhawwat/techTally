import 'dart:async';
import 'package:sqflite/sqflite.dart';
import 'cache_migration_service.dart';

class OfflineDatabase {
  static final OfflineDatabase _instance = OfflineDatabase._internal();
  factory OfflineDatabase() => _instance;

  Database? _db;
  final CacheMigrationService _migrationService = CacheMigrationService();
  bool _useMemoryStore = false;
  final Map<String, Map<String, dynamic>> _memoryStore = {};

  OfflineDatabase._internal();

  bool get isOpen => _db != null || _useMemoryStore;

  void enableMemoryStoreForTesting() {
    _useMemoryStore = true;
    _memoryStore.clear();
  }

  Future<void> init({String path = 'techytally_local_cache.db'}) async {
    if (_useMemoryStore) return;
    if (_db != null && _db!.isOpen) return;

    try {
      _db = await openDatabase(
        path,
        version: CacheMigrationService.currentVersion,
        onCreate: (db, version) async {
          await _migrationService.runMigrations(db, 0, version);
        },
        onUpgrade: (db, oldVersion, newVersion) async {
          await _migrationService.runMigrations(db, oldVersion, newVersion);
        },
      );
    } catch (_) {
      // Graceful fallback to memory store if native sqlite driver is not bound
      _useMemoryStore = true;
    }
  }

  Future<void> upsert(Map<String, dynamic> row) async {
    if (_useMemoryStore) {
      _memoryStore[row['id'] as String] = Map<String, dynamic>.from(row);
      return;
    }
    await init();
    await _db!.insert(
      'cache_records',
      row,
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Map<String, dynamic>?> get(String id) async {
    if (_useMemoryStore) {
      final entry = _memoryStore[id];
      return entry != null ? Map<String, dynamic>.from(entry) : null;
    }
    await init();
    final results = await _db!.query(
      'cache_records',
      where: 'id = ?',
      whereArgs: [id],
      limit: 1,
    );
    if (results.isEmpty) return null;
    return Map<String, dynamic>.from(results.first);
  }

  Future<List<Map<String, dynamic>>> queryByType({
    required String userId,
    required String businessId,
    required String dataType,
  }) async {
    if (_useMemoryStore) {
      return _memoryStore.values
          .where((r) =>
              r['user_id'] == userId &&
              r['business_id'] == businessId &&
              r['data_type'] == dataType)
          .map((r) => Map<String, dynamic>.from(r))
          .toList();
    }
    await init();
    final results = await _db!.query(
      'cache_records',
      where: 'user_id = ? AND business_id = ? AND data_type = ?',
      whereArgs: [userId, businessId, dataType],
      orderBy: 'last_sync_at DESC',
    );
    return results.map((r) => Map<String, dynamic>.from(r)).toList();
  }

  Future<void> delete(String id) async {
    if (_useMemoryStore) {
      _memoryStore.remove(id);
      return;
    }
    await init();
    await _db!.delete(
      'cache_records',
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  Future<int> deleteForBusiness({
    required String userId,
    required String businessId,
  }) async {
    if (_useMemoryStore) {
      final keysToRemove = _memoryStore.keys
          .where((k) =>
              _memoryStore[k]!['user_id'] == userId &&
              _memoryStore[k]!['business_id'] == businessId)
          .toList();
      for (final k in keysToRemove) {
        _memoryStore.remove(k);
      }
      return keysToRemove.length;
    }
    await init();
    return await _db!.delete(
      'cache_records',
      where: 'user_id = ? AND business_id = ?',
      whereArgs: [userId, businessId],
    );
  }

  Future<int> deleteForUser(String userId) async {
    if (_useMemoryStore) {
      final keysToRemove = _memoryStore.keys
          .where((k) => _memoryStore[k]!['user_id'] == userId)
          .toList();
      for (final k in keysToRemove) {
        _memoryStore.remove(k);
      }
      return keysToRemove.length;
    }
    await init();
    return await _db!.delete(
      'cache_records',
      where: 'user_id = ?',
      whereArgs: [userId],
    );
  }

  Future<int> deleteExpired(int nowTimestamp) async {
    if (_useMemoryStore) {
      final keysToRemove = _memoryStore.keys.where((k) {
        final exp = _memoryStore[k]!['expires_at'] as int?;
        return exp != null && exp < nowTimestamp;
      }).toList();
      for (final k in keysToRemove) {
        _memoryStore.remove(k);
      }
      return keysToRemove.length;
    }
    await init();
    return await _db!.delete(
      'cache_records',
      where: 'expires_at IS NOT NULL AND expires_at < ?',
      whereArgs: [nowTimestamp],
    );
  }

  Future<void> clearAll() async {
    if (_useMemoryStore) {
      _memoryStore.clear();
      return;
    }
    await init();
    await _db!.delete('cache_records');
  }

  Future<void> close() async {
    if (_db != null && _db!.isOpen) {
      await _db!.close();
      _db = null;
    }
    _memoryStore.clear();
  }
}
