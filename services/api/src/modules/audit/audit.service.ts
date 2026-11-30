import { AuditLogModel } from './audit.model';

export interface RecordAuditEventInput {
  eventType: string;
  actor: {
    userId?: string;
    userEmail?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  target?: {
    entityType?: string;
    entityId?: string;
    businessId?: string;
  };
  details?: Record<string, unknown>;
  status: 'SUCCESS' | 'FAILURE';
}

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  'authorization'
]);

function sanitizeDetails(data?: Record<string, unknown>): Record<string, unknown> {
  if (!data) return {};
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      cleaned[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      cleaned[key] = sanitizeDetails(value as Record<string, unknown>);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export class AuditService {
  /**
   * Asynchronously records an audit event without blocking the calling handler.
   */
  public static async record(input: RecordAuditEventInput): Promise<void> {
    try {
      const sanitized = sanitizeDetails(input.details);
      await AuditLogModel.create({
        eventType: input.eventType,
        actor: input.actor,
        target: input.target || {},
        details: sanitized,
        status: input.status
      });
    } catch (err: unknown) {
      // Never throw from audit recording to avoid breaking user-facing operations
      // eslint-disable-next-line no-console
      console.error('[AuditService] Failed to record audit log:', err instanceof Error ? err.message : err);
    }
  }
}
