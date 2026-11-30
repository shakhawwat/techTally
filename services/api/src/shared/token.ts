import crypto from 'node:crypto';

export interface RefreshTokenMaterial {
  rawToken: string;
  tokenHash: string;
  sessionPublicId: string;
}

/**
 * Computes SHA-256 hash of a string.
 */
export function hashToken(secret: string): string {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

/**
 * Generates an opaque, cryptographically secure refresh token.
 * Format: rt_<sessionPublicId>_<64-char-hex-secret>
 */
export function generateOpaqueRefreshToken(sessionPublicId: string): RefreshTokenMaterial {
  const secret = crypto.randomBytes(32).toString('hex');
  const rawToken = `rt_${sessionPublicId}_${secret}`;
  const tokenHash = hashToken(secret);

  return {
    rawToken,
    tokenHash,
    sessionPublicId
  };
}

/**
 * Parses an opaque refresh token and extracts its components.
 */
export function parseRefreshToken(rawToken: string): { sessionPublicId: string; secret: string } | null {
  if (typeof rawToken !== 'string' || !rawToken.startsWith('rt_')) {
    return null;
  }
  const parts = rawToken.split('_');
  if (parts.length < 3) {
    return null;
  }
  // parts[0] = 'rt', parts[1..N-1] = sessionPublicId parts, parts[N] = secret
  const secret = parts[parts.length - 1];
  const sessionPublicId = parts.slice(1, parts.length - 1).join('_');

  if (!sessionPublicId || !secret || secret.length !== 64) {
    return null;
  }

  return { sessionPublicId, secret };
}
