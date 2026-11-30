export type DataClassification = 'public' | 'operational' | 'sensitive' | 'credentials';

export type CacheValidityStatus = 'valid' | 'stale' | 'expired' | 'locked' | 'corrupted' | 'notCached';

export type OfflineFeatureStatus = 'availableOffline' | 'onlineOnly' | 'cacheExpired' | 'cacheLocked' | 'notCached';

export type ConnectivityStatus = 'online' | 'offline' | 'connecting' | 'backendUnavailable' | 'authRequired';

export interface CacheMetadata {
  id: string;
  userId: string;
  businessId: string;
  dataType: string;
  recordKey: string;
  schemaVersion: number;
  serverRevision?: string;
  lastSyncAt: number;
  expiresAt?: number;
  classification: DataClassification;
  validityStatus: CacheValidityStatus;
  isEncrypted: boolean;
}

export interface CacheRecordRow extends CacheMetadata {
  payload: string; // JSON string
}
