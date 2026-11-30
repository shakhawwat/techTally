import { Router, Request, Response } from 'express';
import { getDatabaseState } from '../../database';
import { getRedisState } from '../../redis';

export const healthRouter = Router();

const SERVICE_NAME = 'techytally-api';
const SERVICE_VERSION = '0.1.0';

/**
 * GET /api/v1/health/live
 * Process liveness check for container orchestrators (Kubernetes / Docker).
 * Returns HTTP 200 as long as the HTTP event loop is running, regardless of DB state.
 */
healthRouter.get('/health/live', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development'
    },
    meta: {
      requestId: req.id || 'system',
      timestamp: new Date().toISOString()
    }
  });
});

/**
 * GET /api/v1/health/ready
 * Readiness probe verifying all critical infrastructure dependencies.
 * MongoDB is strictly required for database-backed accounting SaaS operations.
 * Returns HTTP 200 when ready, HTTP 503 if required dependencies are degraded/down.
 */
healthRouter.get('/health/ready', async (req: Request, res: Response) => {
  const [dbState, redisState] = await Promise.all([
    getDatabaseState(),
    getRedisState()
  ]);

  const isDbReady = dbState.connected && dbState.status === 'connected';
  const isRedisReady = redisState.ready;

  // MongoDB is strictly required for database operations.
  // Redis is an operational dependency (queues/cache).
  const isReady = isDbReady;
  const overallStatus = isDbReady && isRedisReady ? 'ok' : isDbReady ? 'degraded' : 'down';
  const httpStatus = isReady ? 200 : 503;

  res.status(httpStatus).json({
    success: isReady,
    data: {
      status: overallStatus,
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      environment: process.env.NODE_ENV || 'development',
      ready: isReady,
      dependencies: {
        database: {
          required: true,
          status: dbState.status,
          ready: isDbReady,
          isReplicaSet: dbState.isReplicaSet,
          pingMs: dbState.pingMs
        },
        redis: {
          required: false, // Optional for core API bootstrap; required for queue workers
          status: redisState.status,
          ready: isRedisReady,
          pingMs: redisState.pingMs
        }
      }
    },
    meta: {
      requestId: req.id || 'system',
      timestamp: new Date().toISOString()
    }
  });
});

/**
 * GET /api/v1/health
 * General diagnostic health endpoint maintaining backwards compatibility with Step 02 contract.
 */
healthRouter.get('/health', async (req: Request, res: Response) => {
  const uptimeSeconds = process.uptime();
  const [dbState, redisState] = await Promise.all([
    getDatabaseState(),
    getRedisState()
  ]);

  const isDbConnected = dbState.connected;
  const isRedisReady = redisState.ready;

  let overallStatus: 'ok' | 'degraded' | 'down' = 'ok';
  if (!isDbConnected && !isRedisReady) {
    overallStatus = 'down';
  } else if (!isDbConnected || !isRedisReady) {
    overallStatus = 'degraded';
  }

  res.status(200).json({
    success: true,
    data: {
      status: overallStatus,
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      uptimeSeconds: Math.floor(uptimeSeconds),
      environment: process.env.NODE_ENV || 'development',
      components: {
        httpServer: 'healthy',
        database: {
          status: dbState.status,
          replicaSet: dbState.replicaSetName,
          isReplicaSet: dbState.isReplicaSet,
          pingMs: dbState.pingMs,
          notice: !isDbConnected
            ? dbState.lastError || 'MongoDB connection not active.'
            : undefined
        },
        redis: {
          status: redisState.status,
          ready: redisState.ready,
          pingMs: redisState.pingMs,
          notice: !isRedisReady
            ? redisState.lastError || 'Redis client not active or PING pending.'
            : undefined
        }
      }
    },
    meta: {
      requestId: req.id || 'system',
      timestamp: new Date().toISOString()
    }
  });
});
