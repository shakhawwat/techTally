import { OfflineDatabase } from './offlineDatabase';

export class CacheInvalidationService {
  private db: OfflineDatabase;

  public constructor(db?: OfflineDatabase) {
    this.db = db || OfflineDatabase.getInstance();
  }

  public async purgeExpired(): Promise<number> {
    return this.db.deleteExpired(Date.now());
  }

  public async invalidateBusiness(userId: string, businessId: string): Promise<number> {
    return this.db.deleteForBusiness(userId, businessId);
  }

  public async invalidateUser(userId: string): Promise<number> {
    return this.db.deleteForUser(userId);
  }

  public async clearAll(): Promise<void> {
    return this.db.clearAll();
  }
}
