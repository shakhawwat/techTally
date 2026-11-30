import 'offline_types.dart';

class CacheMetadata {
  final String recordId;
  final String userId;
  final String businessId;
  final String dataType;
  final String recordKey;
  final int schemaVersion;
  final String? serverRevision;
  final DateTime lastSyncAt;
  final DateTime? expiresAt;
  final DataClassification classification;
  final CacheValidityStatus validityStatus;
  final bool isEncrypted;

  CacheMetadata({
    required this.recordId,
    required this.userId,
    required this.businessId,
    required this.dataType,
    required this.recordKey,
    required this.schemaVersion,
    this.serverRevision,
    required this.lastSyncAt,
    this.expiresAt,
    required this.classification,
    required this.validityStatus,
    this.isEncrypted = false,
  });

  bool get isExpired {
    if (expiresAt == null) return false;
    return DateTime.now().isAfter(expiresAt!);
  }

  bool get isValid => validityStatus == CacheValidityStatus.valid && !isExpired;

  Map<String, dynamic> toMap() {
    return {
      'id': recordId,
      'user_id': userId,
      'business_id': businessId,
      'data_type': dataType,
      'record_key': recordKey,
      'schema_version': schemaVersion,
      'server_revision': serverRevision,
      'last_sync_at': lastSyncAt.millisecondsSinceEpoch,
      'expires_at': expiresAt?.millisecondsSinceEpoch,
      'classification': classification.name,
      'validity_status': validityStatus.name,
      'is_encrypted': isEncrypted ? 1 : 0,
    };
  }

  factory CacheMetadata.fromMap(Map<String, dynamic> map) {
    return CacheMetadata(
      recordId: map['id'] as String,
      userId: map['user_id'] as String,
      businessId: map['business_id'] as String,
      dataType: map['data_type'] as String,
      recordKey: map['record_key'] as String,
      schemaVersion: (map['schema_version'] as num).toInt(),
      serverRevision: map['server_revision'] as String?,
      lastSyncAt: DateTime.fromMillisecondsSinceEpoch((map['last_sync_at'] as num).toInt()),
      expiresAt: map['expires_at'] != null
          ? DateTime.fromMillisecondsSinceEpoch((map['expires_at'] as num).toInt())
          : null,
      classification: DataClassification.values.firstWhere(
        (c) => c.name == map['classification'],
        orElse: () => DataClassification.operational,
      ),
      validityStatus: CacheValidityStatus.values.firstWhere(
        (v) => v.name == map['validity_status'],
        orElse: () => CacheValidityStatus.valid,
      ),
      isEncrypted: (map['is_encrypted'] as num? ?? 0) == 1,
    );
  }
}
