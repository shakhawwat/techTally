import { CacheRepository } from './cacheRepository';
import { ConnectivityService } from './connectivityService';
import type { CacheMetadata } from './offlineTypes';

export class SyncCoordinator {
  private static instance: SyncCoordinator;
  private cache: CacheRepository;
  private connectivity: ConnectivityService;
  private inFlightRequests: Map<string, Promise<any>> = new Map();

  public constructor(cache?: CacheRepository, connectivity?: ConnectivityService) {
    this.cache = cache || CacheRepository.getInstance();
    this.connectivity = connectivity || ConnectivityService.getInstance();
  }

  public static getInstance(): SyncCoordinator {
    if (!SyncCoordinator.instance) {
      SyncCoordinator.instance = new SyncCoordinator();
    }
    return SyncCoordinator.instance;
  }

  public async syncOrGetCached<T>(params: {
    userId: string;
    businessId: string;
    dataType: string;
    recordKey: string;
    fetchRemote: () => Promise<T>;
    forceRefresh?: boolean;
    customTtlMs?: number;
  }): Promise<{ data: T | null; isFromCache: boolean; isStale: boolean }> {
    const { userId, businessId, dataType, recordKey, fetchRemote, forceRefresh = false, customTtlMs } = params;
    const flightKey = `${userId}:${businessId}:${dataType}:${recordKey}`;

    if (this.inFlightRequests.has(flightKey)) {
      const data = await this.inFlightRequests.get(flightKey);
      return { data, isFromCache: false, isStale: false };
    }

    if (this.connectivity.isOnline() && (forceRefresh || true)) {
      const fetchPromise = (async () => {
        try {
          const remoteData = await fetchRemote();
          await this.cache.saveSnapshot({
            userId,
            businessId,
            dataType,
            recordKey,
            data: remoteData,
            customTtlMs,
          });
          return remoteData;
        } catch {
          return null;
        } finally {
          this.inFlightRequests.delete(flightKey);
        }
      })();

      this.inFlightRequests.set(flightKey, fetchPromise);
      const remoteResult = await fetchPromise;
      if (remoteResult !== null) {
        return { data: remoteResult, isFromCache: false, isStale: false };
      }
    }

    // Fallback to local cache
    const cached = await this.cache.getSnapshot<T>({
      userId,
      businessId,
      dataType,
      recordKey,
    });

    const meta = await this.cache.getMetadata({
      userId,
      businessId,
      dataType,
      recordKey,
    });

    const isStale = meta ? (meta.expiresAt ? Date.now() > meta.expiresAt : false) || this.connectivity.isOffline() : false;

    return {
      data: cached,
      isFromCache: true,
      isStale,
    };
  }

  public async getMetadata(params: {
    userId: string;
    businessId: string;
    dataType: string;
    recordKey: string;
  }): Promise<CacheMetadata | null> {
    return this.cache.getMetadata(params);
  }
}
