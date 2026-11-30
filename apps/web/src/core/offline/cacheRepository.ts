import { OfflineDatabase } from './offlineDatabase';
import { OfflineAccessPolicy } from './offlineAccessPolicy';
import type { CacheMetadata, CacheRecordRow } from './offlineTypes';

export class CacheRepository {
  private static instance: CacheRepository;
  private db: OfflineDatabase;

  public constructor(db?: OfflineDatabase) {
    this.db = db || OfflineDatabase.getInstance();
  }

  public static getInstance(): CacheRepository {
    if (!CacheRepository.instance) {
      CacheRepository.instance = new CacheRepository();
    }
    return CacheRepository.instance;
  }

  private buildRecordId(userId: string, businessId: string, dataType: string, recordKey: string): string {
    return `${userId}:${businessId}:${dataType}:${recordKey}`;
  }

  public async saveSnapshot<T = any>(params: {
    userId: string;
    businessId: string;
    dataType: string;
    recordKey: string;
    data: T;
    schemaVersion?: number;
    serverRevision?: string;
    customTtlMs?: number;
  }): Promise<boolean> {
    const { userId, businessId, dataType, recordKey, data, schemaVersion = 1, serverRevision, customTtlMs } = params;

    // Strict web security check
    if (!OfflineAccessPolicy.isCachePermitted(dataType)) {
      return false; // Prohibited from browser IndexedDB
    }

    const classification = OfflineAccessPolicy.getClassification(dataType);
    const ttl = customTtlMs ?? OfflineAccessPolicy.getDefaultTtl(dataType);
    const now = Date.now();
    const expiresAt = now + ttl;
    const recordId = this.buildRecordId(userId, businessId, dataType, recordKey);

    const row: CacheRecordRow = {
      id: recordId,
      userId,
      businessId,
      dataType,
      recordKey,
      schemaVersion,
      serverRevision,
      lastSyncAt: now,
      expiresAt,
      classification,
      validityStatus: 'valid',
      isEncrypted: false,
      payload: JSON.stringify(data),
    };

    await this.db.put(row);
    return true;
  }

  public async getSnapshot<T = any>(params: {
    userId: string;
    businessId: string;
    dataType: string;
    recordKey: string;
    isAuthenticated?: boolean;
  }): Promise<T | null> {
    const { userId, businessId, dataType, recordKey, isAuthenticated = true } = params;
    const recordId = this.buildRecordId(userId, businessId, dataType, recordKey);

    const row = await this.db.get(recordId);
    if (!row) return null;

    const status = OfflineAccessPolicy.evaluateStatus(row, isAuthenticated);
    if (status === 'cacheLocked' || status === 'notCached' || status === 'onlineOnly') {
      return null;
    }

    try {
      return JSON.parse(row.payload) as T;
    } catch {
      return null;
    }
  }

  public async getMetadata(params: {
    userId: string;
    businessId: string;
    dataType: string;
    recordKey: string;
  }): Promise<CacheMetadata | null> {
    const { userId, businessId, dataType, recordKey } = params;
    const recordId = this.buildRecordId(userId, businessId, dataType, recordKey);
    const row = await this.db.get(recordId);
    if (!row) return null;

    const { payload, ...meta } = row;
    return meta;
  }

  public async deleteSnapshot(params: {
    userId: string;
    businessId: string;
    dataType: string;
    recordKey: string;
  }): Promise<void> {
    const { userId, businessId, dataType, recordKey } = params;
    const recordId = this.buildRecordId(userId, businessId, dataType, recordKey);
    await this.db.delete(recordId);
  }
}
