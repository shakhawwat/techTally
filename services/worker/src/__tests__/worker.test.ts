import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import {
  connectWorkerRedis,
  disconnectWorkerRedis,
  getWorkerRedisState,
  maskRedisUrl
} from '../redis/redis.client';
import { initializeWorker, shutdownWorker } from '../index';

describe('Background Worker Connection & Dormant Mode', () => {
  before(async () => {
    await disconnectWorkerRedis();
  });

  after(async () => {
    await shutdownWorker();
  });

  it('masks redis url safely in worker', () => {
    const raw = 'redis://:workerpass@127.0.0.1:6380/0';
    const masked = maskRedisUrl(raw);
    assert.ok(!masked.includes('workerpass'));
    assert.ok(masked.includes('***'));
  });

  it('connects to redis in worker and verifies readiness', async () => {
    const client = await connectWorkerRedis();
    assert.ok(client);

    const ping = await client.ping();
    assert.strictEqual(ping, 'PONG');

    const state = await getWorkerRedisState();
    assert.strictEqual(state.ready, true);
    assert.strictEqual(state.status, 'connected');
  });

  it('initializes worker in dormant mode without executing background jobs', async () => {
    // Should run initializeWorker cleanly
    await assert.doesNotReject(async () => {
      await initializeWorker();
    });

    const state = await getWorkerRedisState();
    assert.strictEqual(state.ready, true);
  });

  it('shuts down worker cleanly', async () => {
    await assert.doesNotReject(async () => {
      await shutdownWorker();
    });

    const state = await getWorkerRedisState();
    assert.strictEqual(state.ready, false);
  });
});
