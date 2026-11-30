import 'package:sqflite/sqflite.dart';

class CacheMigrationService {
  static const int currentVersion = 2;

  Future<void> runMigrations(Database db, int oldVersion, int newVersion) async {
    // Create migrations tracker table if not exists
    await db.execute('''
      CREATE TABLE IF NOT EXISTS cache_migrations (
        version INTEGER PRIMARY KEY,
        applied_at INTEGER NOT NULL,
        description TEXT
      );
    ''');

    if (oldVersion < 1) {
      await _applyV1(db);
    }
    if (oldVersion < 2 && newVersion >= 2) {
      await _applyV2(db);
    }
  }

  Future<void> _applyV1(Database db) async {
    await db.execute('''
      CREATE TABLE IF NOT EXISTS cache_records (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        business_id TEXT NOT NULL,
        data_type TEXT NOT NULL,
        record_key TEXT NOT NULL,
        schema_version INTEGER NOT NULL,
        server_revision TEXT,
        last_sync_at INTEGER NOT NULL,
        expires_at INTEGER,
        classification TEXT NOT NULL,
        validity_status TEXT NOT NULL,
        payload TEXT NOT NULL,
        is_encrypted INTEGER NOT NULL DEFAULT 0
      );
    ''');

    await db.execute('''
      CREATE INDEX IF NOT EXISTS idx_cache_user_biz_type
      ON cache_records (user_id, business_id, data_type);
    ''');

    await db.execute('''
      CREATE INDEX IF NOT EXISTS idx_cache_expires
      ON cache_records (expires_at);
    ''');

    await db.insert('cache_migrations', {
      'version': 1,
      'applied_at': DateTime.now().millisecondsSinceEpoch,
      'description': 'Initial cache schema with tenant isolation and TTL index',
    });
  }

  Future<void> _applyV2(Database db) async {
    await db.execute('''
      CREATE INDEX IF NOT EXISTS idx_cache_last_sync
      ON cache_records (last_sync_at);
    ''');

    await db.execute('''
      CREATE INDEX IF NOT EXISTS idx_cache_validity
      ON cache_records (validity_status);
    ''');

    await db.insert('cache_migrations', {
      'version': 2,
      'applied_at': DateTime.now().millisecondsSinceEpoch,
      'description': 'Added indexes for sync recency and validity status',
    });
  }
}
