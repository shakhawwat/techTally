import mongoose, { Connection, ClientSession } from 'mongoose';
import { env } from '../config/env';
import { DatabaseConnectOptions, DatabaseState, ConnectionStatus, TransactionWork } from './types';

/**
 * Strips credentials from a MongoDB URI for safe logging.
 */
export function maskMongoUri(uri: string): string {
  try {
    const url = new URL(uri.replace(/^mongodb(\+srv)?:\/\//, 'http://'));
    const protocol = uri.startsWith('mongodb+srv://') ? 'mongodb+srv://' : 'mongodb://';
    const authPart = url.username ? '***:***@' : '';
    const searchPart = url.search ? url.search : '';
    return `${protocol}${authPart}${url.host}${url.pathname}${searchPart}`;
  } catch {
    return uri.replace(/\/\/[^@]+@/, '//***:***@');
  }
}

class DatabaseManager {
  private static instance: DatabaseManager;
  private connection: Connection | null = null;
  private status: ConnectionStatus = 'disconnected';
  private lastError: string | undefined = undefined;
  private lastConnectedAt: Date | undefined = undefined;
  private isConnectingPromise: Promise<Connection> | null = null;

  private constructor() {
    this.setupMongooseListeners();
  }

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  private setupMongooseListeners(): void {
    mongoose.connection.on('connected', () => {
      this.status = 'connected';
      this.lastConnectedAt = new Date();
      this.lastError = undefined;
      // eslint-disable-next-line no-console
      console.log(`[Database] MongoDB connection established successfully.`);
    });

    mongoose.connection.on('error', (err: Error) => {
      this.status = 'error';
      this.lastError = err.message;
      // eslint-disable-next-line no-console
      console.error(`[Database] MongoDB connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      if (this.status !== 'disconnecting') {
        this.status = 'disconnected';
      }
      // eslint-disable-next-line no-console
      console.log(`[Database] MongoDB disconnected.`);
    });

    mongoose.connection.on('reconnected', () => {
      this.status = 'connected';
      // eslint-disable-next-line no-console
      console.log(`[Database] MongoDB reconnected.`);
    });
  }

  /**
   * Initializes or returns the existing MongoDB Mongoose connection.
   * Employs bounded retry backoff for resilient container startup.
   */
  public async connect(options: DatabaseConnectOptions = {}): Promise<Connection> {
    // If already connected and ready, reuse connection
    if (this.connection && mongoose.connection.readyState === 1) {
      return this.connection;
    }

    // If currently in the middle of connecting, return existing in-flight promise
    if (this.isConnectingPromise) {
      return this.isConnectingPromise;
    }

    const uri = options.uri || env.MONGODB_URI;
    const dbName = options.dbName || env.MONGODB_DB_NAME;
    const maxRetries = options.maxRetries ?? 5;
    const initialDelay = options.retryInitialDelayMs ?? 1000;
    const maxPoolSize = options.maxPoolSize ?? 50;
    const minPoolSize = options.minPoolSize ?? 5;
    const serverSelectionTimeoutMS = options.serverSelectionTimeoutMS ?? 5000;
    const connectTimeoutMS = options.connectTimeoutMS ?? 10000;

    const safeUri = maskMongoUri(uri);
    // eslint-disable-next-line no-console
    console.log(`[Database] Connecting to MongoDB: ${safeUri} (Database: ${dbName})...`);

    this.status = 'connecting';
    this.lastError = undefined;

    this.isConnectingPromise = (async () => {
      let attempt = 0;
      let delay = initialDelay;

      while (attempt < maxRetries) {
        attempt += 1;
        try {
          if (env.MONGODB_DEBUG) {
            mongoose.set('debug', true);
          }

          const mongooseInstance = await mongoose.connect(uri, {
            dbName,
            maxPoolSize,
            minPoolSize,
            serverSelectionTimeoutMS,
            connectTimeoutMS,
            retryWrites: true
          });

          this.connection = mongooseInstance.connection;
          this.status = 'connected';
          this.lastConnectedAt = new Date();
          this.isConnectingPromise = null;
          return this.connection;
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          this.lastError = errMsg;
          // eslint-disable-next-line no-console
          console.warn(`[Database] Connection attempt ${attempt}/${maxRetries} failed: ${errMsg}`);

          if (attempt >= maxRetries) {
            this.status = 'error';
            this.isConnectingPromise = null;
            throw new Error(`Failed to connect to MongoDB after ${maxRetries} attempts. Last error: ${errMsg}`);
          }

          // Exponential backoff with capped jitter
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay = Math.min(delay * 2, 8000);
        }
      }

      this.status = 'error';
      this.isConnectingPromise = null;
      throw new Error(`Exhausted all ${maxRetries} connection attempts to MongoDB.`);
    })();

    return this.isConnectingPromise;
  }

  /**
   * Gracefully closes the MongoDB connection.
   */
  public async disconnect(): Promise<void> {
    if (mongoose.connection.readyState === 0) {
      this.status = 'disconnected';
      return;
    }

    this.status = 'disconnecting';
    // eslint-disable-next-line no-console
    console.log('[Database] Closing MongoDB connection gracefully...');

    try {
      await mongoose.disconnect();
      this.connection = null;
      this.status = 'disconnected';
      // eslint-disable-next-line no-console
      console.log('[Database] MongoDB connection closed.');
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.status = 'error';
      this.lastError = errMsg;
      // eslint-disable-next-line no-console
      console.error(`[Database] Error during MongoDB disconnect: ${errMsg}`);
      throw err;
    }
  }

  /**
   * Returns current health and diagnostic metadata.
   */
  public async getState(): Promise<DatabaseState> {
    const readyState = mongoose.connection.readyState;
    let status: ConnectionStatus = this.status;

    if (readyState === 1) status = 'connected';
    else if (readyState === 2) status = 'connecting';
    else if (readyState === 3) status = 'disconnecting';
    else if (readyState === 0 && status !== 'error') status = 'disconnected';

    let pingMs: number | undefined;
    let isReplicaSet = false;
    let replicaSetName: string | null = null;

    if (status === 'connected' && mongoose.connection.db) {
      try {
        const start = Date.now();
        const helloResult = await mongoose.connection.db.admin().command({ hello: 1 });
        pingMs = Date.now() - start;
        isReplicaSet = Boolean(helloResult.setName);
        replicaSetName = helloResult.setName || null;
      } catch (err: unknown) {
        status = 'error';
        this.lastError = err instanceof Error ? err.message : String(err);
      }
    }

    return {
      status,
      connected: status === 'connected',
      databaseName: mongoose.connection.name || undefined,
      host: mongoose.connection.host || undefined,
      replicaSetName,
      isReplicaSet,
      lastConnectedAt: this.lastConnectedAt,
      lastError: this.lastError,
      pingMs
    };
  }

  /**
   * Executes transactional work within a multi-document ACID session.
   * Guarantees rollback on error and commit on success.
   */
  public async withTransaction<T>(work: TransactionWork<T>): Promise<T> {
    if (!this.connection || mongoose.connection.readyState !== 1) {
      throw new Error('Database is not connected. Cannot initiate multi-document transaction.');
    }

    const session: ClientSession = await mongoose.startSession();
    try {
      let result: T | undefined;
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result as T;
    } finally {
      await session.endSession();
    }
  }

  public getConnection(): Connection | null {
    return this.connection;
  }
}

export const databaseManager = DatabaseManager.getInstance();

export const connectDatabase = (options?: DatabaseConnectOptions): Promise<Connection> =>
  databaseManager.connect(options);

export const disconnectDatabase = (): Promise<void> =>
  databaseManager.disconnect();

export const getDatabaseState = (): Promise<DatabaseState> =>
  databaseManager.getState();

export const withTransaction = <T>(work: TransactionWork<T>): Promise<T> =>
  databaseManager.withTransaction(work);
