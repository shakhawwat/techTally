import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';
import crypto from 'node:crypto';
import { AccessTokenPayload } from '@techytally/contracts';
import { env } from '../config/env';

export interface UserTokenClaims {
  sub: string; // User publicId
  email: string;
  preferredLanguage: 'bn' | 'en';
}

/**
 * Signs a short-lived access token.
 */
export function signAccessToken(claims: UserTokenClaims): { token: string; expiresInSeconds: number } {
  const jti = crypto.randomUUID();
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_ACCESS_EXPIRY as any,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    jwtid: jti
  };

  const token = jwt.sign(
    {
      sub: claims.sub,
      email: claims.email,
      preferredLanguage: claims.preferredLanguage,
      type: 'access'
    },
    env.JWT_ACCESS_SECRET,
    options
  );

  // Parse expires in seconds (default 15 mins = 900s)
  const decoded = jwt.decode(token) as { exp?: number; iat?: number } | null;
  const expiresInSeconds = decoded?.exp && decoded?.iat ? decoded.exp - decoded.iat : 900;

  return { token, expiresInSeconds };
}

/**
 * Verifies and decodes an access token.
 * Validates cryptographic signature, algorithm, issuer, audience, and expiration.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const options: VerifyOptions = {
    algorithms: ['HS256'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE
  };

  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, options) as any;

  if (payload.type !== 'access') {
    throw new Error('INVALID_TOKEN_TYPE');
  }

  return payload as AccessTokenPayload;
}
