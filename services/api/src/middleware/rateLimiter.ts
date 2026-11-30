import { Request, Response, NextFunction } from 'express';
import { getRedisClient } from '../redis';

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, MemoryBucket>();

// Periodic cleanup of in-memory fallback store
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of memoryStore.entries()) {
    if (bucket.resetAt <= now) {
      memoryStore.delete(key);
    }
  }
}, 60000).unref();

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
}

/**
 * Redis-backed rate limiting middleware with resilient in-memory fallback.
 * Guarantees rate limiting is never silently disabled even during Redis outages.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const { windowMs, maxRequests, keyPrefix = 'rl' } = options;
  const windowSeconds = Math.ceil(windowMs / 1000);

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
      req.socket.remoteAddress ||
      'unknown-ip';
    const key = `${keyPrefix}:${clientIp}`;

    let currentCount = 0;
    let resetTimeMs = Date.now() + windowMs;
    const redis = getRedisClient();

    let usedRedis = false;
    if (redis && redis.status === 'ready') {
      try {
        const results = await redis
          .multi()
          .incr(key)
          .ttl(key)
          .exec();

        if (results && results[0] && !results[0][0]) {
          currentCount = Number(results[0][1]);
          const ttl = Number(results[1]?.[1]);

          if (ttl === -1) {
            // Key has no expiry set; set it
            await redis.expire(key, windowSeconds);
            resetTimeMs = Date.now() + windowMs;
          } else if (ttl > 0) {
            resetTimeMs = Date.now() + ttl * 1000;
          }
          usedRedis = true;
        }
      } catch {
        // Redis command failed, proceed to memory fallback below
        usedRedis = false;
      }
    }

    // In-memory fallback if Redis is unavailable or errored
    if (!usedRedis) {
      const now = Date.now();
      const bucket = memoryStore.get(key);

      if (!bucket || bucket.resetAt <= now) {
        currentCount = 1;
        resetTimeMs = now + windowMs;
        memoryStore.set(key, { count: 1, resetAt: resetTimeMs });
      } else {
        bucket.count += 1;
        currentCount = bucket.count;
        resetTimeMs = bucket.resetAt;
      }
    }

    const remaining = Math.max(0, maxRequests - currentCount);
    res.setHeader('RateLimit-Limit', maxRequests);
    res.setHeader('RateLimit-Remaining', remaining);
    res.setHeader('RateLimit-Reset', Math.ceil(resetTimeMs / 1000));

    if (currentCount > maxRequests) {
      res.setHeader('Retry-After', Math.ceil((resetTimeMs - Date.now()) / 1000));
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please slow down and try again later.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    next();
  };
}
