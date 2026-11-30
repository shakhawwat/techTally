import Redis, { RedisOptions } from 'ioredis';
import { env } from '../config/env';
import { RedisConnectOptions, RedisConnectionStatus, RedisState } from './types';

export function maskRedisUrl(urlOrHost: string): string {
  try {
    if (urlOrHost.startsWith('redis://') || urlOrHost.startsWith('rediss://')) {
      const parsed = new URL(urlOrHost);
      if (parsed.password) {
        parsed.password = '***';
      }
      return parsed.toString();
    }
    return urlOrHost;
  } catch {
    return urlOrHost.replace(/:[^@]+@/, ':***@');
  }
}

class WorkerRedisManager {
  private static instance: WorkerRedisManager;
  private client: Redis | null = null;
  private status: RedisConnectionStatus = 'disconnected';
  private lastError: string | undefined = undefined;
  private lastConnectedAt: Date | undefined = undefined;
  private isConnectingPromise: Promise<Redis> | null = null;
  private configuredHost: string = '127.0.0.1';
  private configuredPort: number = 6380;

  private constructor() {}

  public static getInstance(): WorkerRedisManager {
    if (!WorkerRedisManager.instance) {
      WorkerRedisManager.instance = new WorkerRedisManager();
    }
    return WorkerRedisManager.instance;
  }

  public async connect(options: RedisConnectOptions = {}): Promise<Redis> {
    if (this.client && (this.status === 'connected' || this.client.status === 'ready')) {
      return this.client;
    }

    if (this.isConnectingPromise) {
      return this.isConnectingPromise;
    }

    const host = options.host || env.REDIS_HOST;
    const port = options.port || env.REDIS_PORT;
    const url = options.url || env.REDIS_URL;
    const password = options.password !== undefined ? options.password : env.REDIS_PASSWORD;
    const connectTimeout = options.connectTimeoutMs ?? 5000;
    const maxRetries = options.maxRetries ?? 5;

    this.configuredHost = host;
    this.configuredPort = port;

    const safeEndpoint = url ? maskRedisUrl(url) : `${host}:${port}`;
    // eslint-disable-next-line no-console
    console.log(`[Worker Redis] Connecting to Redis at ${safeEndpoint}...`);

    this.status = 'connecting';
    this.lastError = undefined;

    this.isConnectingPromise = (async () => {
      const redisOptions: RedisOptions = {
        connectTimeout,
        lazyConnect: true,
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => {
          if (times > maxRetries) {
            // eslint-disable-next-line no-console
            console.warn(`[Worker Redis] Max retries (${maxRetries}) reached. Halting auto-reconnect.`);
            return null;
          }
          return Math.min(times * 500, 3000);
        }
      };

      if (password) {
        redisOptions.password = password;
      }

      let client: Redis;
      if (url) {
        client = new Redis(url, redisOptions);
      } else {
        redisOptions.host = host;
        redisOptions.port = port;
        client = new Redis(redisOptions);
      }

      client.on('ready', () => {
        this.status = 'connected';
        this.lastConnectedAt = new Date();
        this.lastError = undefined;
        // eslint-disable-next-line no-console
        console.log(`[Worker Redis] Redis client ready.`);
      });

      client.on('error', (err: Error) => {
        this.status = 'error';
        this.lastError = err.message;
        // eslint-disable-next-line no-console
        console.error(`[Worker Redis] Error: ${err.message}`);
      });

      client.on('close', () => {
        if (this.status !== 'error') {
          this.status = 'disconnected';
        }
      });

      try {
        await client.connect();
        this.client = client;
        this.status = 'connected';
        this.lastConnectedAt = new Date();
        this.isConnectingPromise = null;
        return client;
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        this.status = 'error';
        this.lastError = errMsg;
        this.isConnectingPromise = null;
        try {
          client.disconnect();
        } catch {
          // ignore
        }
        throw new Error(`Worker Redis connection failed to ${safeEndpoint}: ${errMsg}`);
      }
    })();

    return this.isConnectingPromise;
  }

  public async disconnect(): Promise<void> {
    if (!this.client) {
      this.status = 'disconnected';
      return;
    }

    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    } finally {
      this.client = null;
      this.status = 'disconnected';
      // eslint-disable-next-line no-console
      console.log('[Worker Redis] Disconnected gracefully.');
    }
  }

  public async getState(): Promise<RedisState> {
    let ready = false;
    let pingMs: number | undefined;

    if (this.client && (this.status === 'connected' || this.client.status === 'ready')) {
      try {
        const start = Date.now();
        const res = await this.client.ping();
        if (res === 'PONG') {
          ready = true;
          pingMs = Date.now() - start;
        }
      } catch (err: unknown) {
        this.status = 'error';
        this.lastError = err instanceof Error ? err.message : String(err);
      }
    }

    return {
      status: this.status,
      ready,
      host: this.configuredHost,
      port: this.configuredPort,
      lastConnectedAt: this.lastConnectedAt,
      lastError: this.lastError,
      pingMs
    };
  }
}

export const workerRedisManager = WorkerRedisManager.getInstance();
export const connectWorkerRedis = (opts?: RedisConnectOptions): Promise<Redis> =>
  workerRedisManager.connect(opts);
export const disconnectWorkerRedis = (): Promise<void> =>
  workerRedisManager.disconnect();
export const getWorkerRedisState = (): Promise<RedisState> =>
  workerRedisManager.getState();
