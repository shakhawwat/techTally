import { env } from './config/env';
import { connectWorkerRedis, disconnectWorkerRedis, getWorkerRedisState } from './redis/redis.client';

/**
 * techyTally Asynchronous Background Worker
 *
 * Designed to process offloaded background tasks including:
 * - Scheduled ledger reconciliations and periodic summaries
 * - Push notifications via Firebase FCM
 * - Automated SMS reminders (e.g. customer due payment reminders)
 * - Heavy accounting report generations (PDF / Excel statements)
 * - Transaction-related asynchronous events and webhook dispatch
 *
 * In Step 03 (Infrastructure & Connectivity):
 * Worker verifies connectivity dependencies without activating active queue consumers
 * or financial operations, remaining in safe dormant mode.
 */

export interface WorkerJobPayload<T = unknown> {
  jobId: string;
  businessId: string;
  eventType: 'SMS_REMINDER' | 'PUSH_NOTIFICATION' | 'REPORT_GENERATION' | 'SCHEDULED_RECONCILIATION';
  data: T;
  createdAt: string;
}

export async function initializeWorker(): Promise<void> {
  // eslint-disable-next-line no-console
  console.log(`[techyTally Worker] Initializing in dormant mode (ENV: ${env.NODE_ENV})...`);

  try {
    // Attempt verification of Redis connectivity
    await connectWorkerRedis();
    const redisState = await getWorkerRedisState();
    // eslint-disable-next-line no-console
    console.log(`[techyTally Worker] Redis dependency verified: ready=${redisState.ready} (status=${redisState.status})`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn(`[techyTally Worker] Redis not connected yet (${msg}). Continuing in dormant mode.`);
  }

  // eslint-disable-next-line no-console
  console.log('[techyTally Worker] Dormant mode active. Active job queues and BullMQ workers deferred to subsequent phases.');
}

export async function shutdownWorker(): Promise<void> {
  // eslint-disable-next-line no-console
  console.log('[techyTally Worker] Shutting down gracefully...');
  await disconnectWorkerRedis();
  // eslint-disable-next-line no-console
  console.log('[techyTally Worker] Shutdown complete.');
}

// Handle signals when running as standalone process
if (require.main === module) {
  initializeWorker().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('[techyTally Worker] Unhandled initialization error:', err);
  });

  const onShutdown = async (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`[techyTally Worker] Received ${signal}`);
    await shutdownWorker();
    process.exit(0);
  };

  process.on('SIGINT', () => onShutdown('SIGINT'));
  process.on('SIGTERM', () => onShutdown('SIGTERM'));
}
