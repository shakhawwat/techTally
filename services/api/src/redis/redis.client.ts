import Redis, { RedisOptions } from 'ioredis';
import { env } from '../config/env';
import { RedisConnectOptions, RedisConnectionStatus, RedisState } from './types';

/**
 * Strips password from Redis URLs for log hygiene.
 */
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

class RedisManager {
  private static instance: RedisManager;
  private client: Redis | null = null;
  private status: RedisConnectionStatus = 'disconnected';
  private lastError: string | undefined = undefined;
  private lastConnectedAt: Date | undefined = undefined;
  private isConnectingPromise: Promise<Redis> | null = null;
  private configuredHost: string = '127.0.0.1';
  private configuredPort: number = 6380;

  private constructor() {}

  public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
  }

  /**
   * Initializes or returns the existing Redis connection.
   */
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
    console.log(`[Redis] Connecting to Redis at ${safeEndpoint}...`);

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
            console.warn(`[Redis] Max retry attempts (${maxRetries}) reached. Halting auto-reconnect.`);
            return null; // Stop reconnecting
          }
          const delay = Math.min(times * 500, 3000);
          return delay;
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

      this.setupEventListeners(client);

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
        // eslint-disable-next-line no-console
        console.error(`[Redis] Connection failed to ${safeEndpoint}: ${errMsg}`);
        try {
          client.disconnect();
        } catch {
          // ignore disconnect cleanup errors
        }
        throw new Error(`Failed to establish Redis connection to ${safeEndpoint}: ${errMsg}`);
      }
    })();

    return this.isConnectingPromise;
  }

  private setupEventListeners(client: Redis): void {
    client.on('connect', () => {
      this.status = 'connecting';
    });

    client.on('ready', () => {
      this.status = 'connected';
      this.lastConnectedAt = new Date();
      this.lastError = undefined;
      // eslint-disable-next-line no-console
      console.log(`[Redis] Redis client connected and ready.`);
    });

    client.on('error', (err: Error) => {
      this.status = 'error';
      this.lastError = err.message;
      // eslint-disable-next-line no-console
      console.error(`[Redis] Redis error: ${err.message}`);
    });

    client.on('close', () => {
      if (this.status !== 'error') {
        this.status = 'disconnected';
      }
      // eslint-disable-next-line no-console
      console.log(`[Redis] Redis connection closed.`);
    });

    client.on('reconnecting', () => {
      this.status = 'reconnecting';
      // eslint-disable-next-line no-console
      console.log(`[Redis] Redis client reconnecting...`);
    });
  }

  /**
   * Gracefully disconnects the Redis client.
   */
  public async disconnect(): Promise<void> {
    if (!this.client) {
      this.status = 'disconnected';
      return;
    }

    // eslint-disable-next-line no-console
    console.log('[Redis] Closing Redis client connection...');
    try {
      await this.client.quit();
    } catch {
      // Force disconnect if quit times out
      this.client.disconnect();
    } finally {
      this.client = null;
      this.status = 'disconnected';
      // eslint-disable-next-line no-console
      console.log('[Redis] Redis client disconnected.');
    }
  }

  /**
   * Diagnostic state check with active PING probe.
   */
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

  public getClient(): Redis | null {
    return this.client;
  }
}

export const redisManager = RedisManager.getInstance();

export const connectRedis = (options?: RedisConnectOptions): Promise<Redis> =>
  redisManager.connect(options);

export const disconnectRedis = (): Promise<void> =>
  redisManager.disconnect();

export const getRedisState = (): Promise<RedisState> =>
  redisManager.getState();

export const getRedisClient = (): Redis | null =>
  redisManager.getClient();
