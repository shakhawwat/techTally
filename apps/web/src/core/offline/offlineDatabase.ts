import type { CacheRecordRow } from './offlineTypes';

const DB_NAME = 'techytally_local_cache';
const DB_VERSION = 2;
const STORE_NAME = 'cache_records';

export class OfflineDatabase {
  private static instance: OfflineDatabase;
  private db: IDBDatabase | null = null;
  private memoryStore: Map<string, CacheRecordRow> = new Map();
  private useMemoryFallback = false;

  private constructor() {}

  public static getInstance(): OfflineDatabase {
    if (!OfflineDatabase.instance) {
      OfflineDatabase.instance = new OfflineDatabase();
    }
    return OfflineDatabase.instance;
  }

  public enableMemoryStoreForTesting(): void {
    this.useMemoryFallback = true;
    this.memoryStore.clear();
  }

  private async openDb(): Promise<IDBDatabase | null> {
    if (this.useMemoryFallback) return null;
    if (this.db) return this.db;
    if (typeof indexedDB === 'undefined') {
      this.useMemoryFallback = true;
      return null;
    }

    return new Promise((resolve) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = request.result;
          const oldVersion = event.oldVersion;

          let store: IDBObjectStore;
          if (oldVersion < 1) {
            store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('by_user_business', ['userId', 'businessId'], { unique: false });
            store.createIndex('by_type', 'dataType', { unique: false });
            store.createIndex('by_expires', 'expiresAt', { unique: false });
          } else {
            store = request.transaction!.objectStore(STORE_NAME);
          }

          if (oldVersion < 2 && !store.indexNames.contains('by_last_sync')) {
            store.createIndex('by_last_sync', 'lastSyncAt', { unique: false });
          }
        };

        request.onsuccess = () => {
          this.db = request.result;
          resolve(this.db);
        };

        request.onerror = () => {
          this.useMemoryFallback = true;
          resolve(null);
        };
      } catch {
        this.useMemoryFallback = true;
        resolve(null);
      }
    });
  }

  public async put(row: CacheRecordRow): Promise<void> {
    if (this.useMemoryFallback) {
      this.memoryStore.set(row.id, { ...row });
      return;
    }

    const db = await this.openDb();
    if (!db) {
      this.memoryStore.set(row.id, { ...row });
      return;
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(row);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async get(id: string): Promise<CacheRecordRow | null> {
    if (this.useMemoryFallback) {
      const item = this.memoryStore.get(id);
      return item ? { ...item } : null;
    }

    const db = await this.openDb();
    if (!db) {
      const item = this.memoryStore.get(id);
      return item ? { ...item } : null;
    }

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  public async queryByType(userId: string, businessId: string, dataType: string): Promise<CacheRecordRow[]> {
    if (this.useMemoryFallback) {
      return Array.from(this.memoryStore.values()).filter(
        (r) => r.userId === userId && r.businessId === businessId && r.dataType === dataType
      );
    }

    const db = await this.openDb();
    if (!db) {
      return Array.from(this.memoryStore.values()).filter(
        (r) => r.userId === userId && r.businessId === businessId && r.dataType === dataType
      );
    }

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list: CacheRecordRow[] = req.result || [];
        resolve(
          list.filter(
            (r) => r.userId === userId && r.businessId === businessId && r.dataType === dataType
          )
        );
      };
      req.onerror = () => resolve([]);
    });
  }

  public async delete(id: string): Promise<void> {
    if (this.useMemoryFallback) {
      this.memoryStore.delete(id);
      return;
    }

    const db = await this.openDb();
    if (!db) {
      this.memoryStore.delete(id);
      return;
    }

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  public async deleteForBusiness(userId: string, businessId: string): Promise<number> {
    if (this.useMemoryFallback) {
      let count = 0;
      for (const [k, v] of this.memoryStore.entries()) {
        if (v.userId === userId && v.businessId === businessId) {
          this.memoryStore.delete(k);
          count++;
        }
      }
      return count;
    }

    const db = await this.openDb();
    if (!db) return 0;

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list: CacheRecordRow[] = req.result || [];
        let deleted = 0;
        for (const row of list) {
          if (row.userId === userId && row.businessId === businessId) {
            store.delete(row.id);
            deleted++;
          }
        }
        resolve(deleted);
      };
      req.onerror = () => resolve(0);
    });
  }

  public async deleteForUser(userId: string): Promise<number> {
    if (this.useMemoryFallback) {
      let count = 0;
      for (const [k, v] of this.memoryStore.entries()) {
        if (v.userId === userId) {
          this.memoryStore.delete(k);
          count++;
        }
      }
      return count;
    }

    const db = await this.openDb();
    if (!db) return 0;

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list: CacheRecordRow[] = req.result || [];
        let deleted = 0;
        for (const row of list) {
          if (row.userId === userId) {
            store.delete(row.id);
            deleted++;
          }
        }
        resolve(deleted);
      };
      req.onerror = () => resolve(0);
    });
  }

  public async deleteExpired(now: number): Promise<number> {
    if (this.useMemoryFallback) {
      let count = 0;
      for (const [k, v] of this.memoryStore.entries()) {
        if (v.expiresAt && v.expiresAt < now) {
          this.memoryStore.delete(k);
          count++;
        }
      }
      return count;
    }

    const db = await this.openDb();
    if (!db) return 0;

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list: CacheRecordRow[] = req.result || [];
        let deleted = 0;
        for (const row of list) {
          if (row.expiresAt && row.expiresAt < now) {
            store.delete(row.id);
            deleted++;
          }
        }
        resolve(deleted);
      };
      req.onerror = () => resolve(0);
    });
  }

  public async clearAll(): Promise<void> {
    this.memoryStore.clear();
    const db = await this.openDb();
    if (!db) return;

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
    this.memoryStore.clear();
  }
}
