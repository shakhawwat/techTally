import { ClientSession } from 'mongoose';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'disconnecting' | 'error';

export interface DatabaseState {
  status: ConnectionStatus;
  connected: boolean;
  databaseName?: string;
  host?: string;
  replicaSetName?: string | null;
  isReplicaSet: boolean;
  lastConnectedAt?: Date;
  lastError?: string;
  pingMs?: number;
}

export interface DatabaseConnectOptions {
  uri?: string;
  dbName?: string;
  maxPoolSize?: number;
  minPoolSize?: number;
  serverSelectionTimeoutMS?: number;
  connectTimeoutMS?: number;
  maxRetries?: number;
  retryInitialDelayMs?: number;
}

export type TransactionWork<T> = (session: ClientSession) => Promise<T>;
