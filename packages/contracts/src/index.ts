/**
 * @techytally/contracts
 * Authoritative shared types, interfaces, and contracts for techyTally.
 */

export * from './tenant';
export * from './auth';
export * from './business';
export * from './accounting';
export * from './khata';
export * from './cashbox';
export * from './inventory';
export * from './sales-purchases';
export * from './pos';
export * from './reports';
export * from './business-tools';

export type MinorUnitAmount = number; // Integer minor currency units (e.g. Poisha / Cents)

export enum CurrencyCode {
  BDT = 'BDT',
  USD = 'USD'
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  BUSINESS_OWNER = 'BUSINESS_OWNER',
  BUSINESS_MANAGER = 'BUSINESS_MANAGER',
  BUSINESS_STAFF = 'BUSINESS_STAFF'
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    requestId: string;
    timestamp: string;
  };
}

export interface HealthStatusResponse {
  status: 'ok' | 'degraded' | 'down';
  service: string;
  version: string;
  uptimeSeconds: number;
  environment: string;
  timestamp: string;
  components?: {
    httpServer: string;
    database: {
      status: 'connected' | 'disconnected' | 'connecting' | 'error';
      notice?: string;
      replicaSet?: string | null;
      pingMs?: number;
    };
    redis: {
      status: 'connected' | 'disconnected' | 'connecting' | 'error';
      notice?: string;
      pingMs?: number;
    };
  };
}
