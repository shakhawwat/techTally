export type RedisConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface RedisState {
  status: RedisConnectionStatus;
  ready: boolean;
  host?: string;
  port?: number;
  lastConnectedAt?: Date;
  lastError?: string;
  pingMs?: number;
}

export interface RedisConnectOptions {
  url?: string;
  host?: string;
  port?: number;
  password?: string;
  connectTimeoutMs?: number;
  maxRetries?: number;
  lazyConnect?: boolean;
}
