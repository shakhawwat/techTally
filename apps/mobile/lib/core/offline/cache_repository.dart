import 'dart:convert';
import 'offline_types.dart';
import 'cache_metadata.dart';
import 'offline_database.dart';
import 'offline_access_policy.dart';
import 'cache_encryption_service.dart';

class CacheRepository {
  static final CacheRepository _instance = CacheRepository._internal();
  factory CacheRepository() => _instance;

  final OfflineDatabase _db;
  final CacheEncryptionService _encryptionService;

  CacheRepository.withDeps({
    required OfflineDatabase db,
    required CacheEncryptionService encryptionService,
  })  : _db = db,
        _encryptionService = encryptionService;

  CacheRepository._internal()
      : _db = OfflineDatabase(),
        _encryptionService = CacheEncryptionService();

  String _buildRecordId({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
  }) {
    return '$userId:$businessId:$dataType:$recordKey';
  }

  Future<void> saveSnapshot({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
    required dynamic data,
    int schemaVersion = 1,
    String? serverRevision,
    Duration? customTtl,
  }) async {
    final classification = OfflineAccessPolicy.getClassification(dataType);
    if (!OfflineAccessPolicy.isCachePermitted(dataType)) {
      throw SecurityException('CREDENTIALS_CACHE_PROHIBITED: Cannot cache $dataType');
    }

    final ttl = customTtl ?? OfflineAccessPolicy.getDefaultTtl(dataType);
    final now = DateTime.now();
    final expiresAt = now.add(ttl);
    final recordId = _buildRecordId(
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
    );

    String payloadStr = jsonEncode(data);
    bool isEncrypted = false;

    if (classification == DataClassification.sensitive) {
      payloadStr = await _encryptionService.encrypt(payloadStr, userId);
      isEncrypted = true;
    }

    final metadata = CacheMetadata(
      recordId: recordId,
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
      schemaVersion: schemaVersion,
      serverRevision: serverRevision,
      lastSyncAt: now,
      expiresAt: expiresAt,
      classification: classification,
      validityStatus: CacheValidityStatus.valid,
      isEncrypted: isEncrypted,
    );

    final row = metadata.toMap();
    row['payload'] = payloadStr;

    await _db.upsert(row);
  }

  Future<dynamic> getSnapshot({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
    bool isAuthenticated = true,
  }) async {
    final recordId = _buildRecordId(
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
    );

    final row = await _db.get(recordId);
    if (row == null) return null;

    final metadata = CacheMetadata.fromMap(row);
    final status = OfflineAccessPolicy.evaluateStatus(
      metadata: metadata,
      isAuthenticated: isAuthenticated,
    );

    if (status == OfflineFeatureStatus.cacheLocked || status == OfflineFeatureStatus.notCached) {
      return null;
    }

    String payloadStr = row['payload'] as String;

    try {
      if (metadata.isEncrypted) {
        payloadStr = await _encryptionService.decrypt(payloadStr, userId);
      }
      return jsonDecode(payloadStr);
    } catch (_) {
      // Return null on corrupt or tampered payload
      return null;
    }
  }

  Future<CacheMetadata?> getMetadata({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
  }) async {
    final recordId = _buildRecordId(
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
    );

    final row = await _db.get(recordId);
    if (row == null) return null;
    return CacheMetadata.fromMap(row);
  }

  Future<void> deleteSnapshot({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
  }) async {
    final recordId = _buildRecordId(
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
    );
    await _db.delete(recordId);
  }
}

class SecurityException implements Exception {
  final String message;
  SecurityException(this.message);

  @override
  String toString() => 'SecurityException: $message';
}
