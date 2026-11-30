import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import {
  connectRedis,
  disconnectRedis,
  getRedisState,
  getRedisClient,
  maskRedisUrl
} from '../redis.client';

describe('Redis Client Connection & Lifecycle', () => {
  before(async () => {
    await disconnectRedis();
  });

  after(async () => {
    await disconnectRedis();
  });

  it('masks passwords in Redis connection URLs safely', () => {
    const raw = 'redis://default:supersecretpassword@127.0.0.1:6380/0';
    const masked = maskRedisUrl(raw);
    assert.ok(!masked.includes('supersecretpassword'));
    assert.ok(masked.includes('***'));
  });

  it('fails gracefully on invalid Redis endpoint without crashing process', async () => {
    await assert.rejects(
      async () => {
        await connectRedis({
          host: '127.0.0.1',
          port: 59999, // Non-existent port
          connectTimeoutMs: 500,
          maxRetries: 0
        });
      },
      (err: Error) => {
        assert.ok(err.message.includes('Failed to establish Redis connection'));
        return true;
      }
    );

    const state = await getRedisState();
    assert.strictEqual(state.status, 'error');
    assert.strictEqual(state.ready, false);
  });

  it('connects successfully to local Redis service and verifies PING response', async () => {
    const client = await connectRedis();
    assert.ok(client, 'Redis instance should be returned');

    const ping = await client.ping();
    assert.strictEqual(ping, 'PONG');

    const state = await getRedisState();
    assert.strictEqual(state.status, 'connected');
    assert.strictEqual(state.ready, true);
    assert.strictEqual(typeof state.pingMs, 'number');
  });

  it('reuses established Redis client connection', async () => {
    const c1 = await connectRedis();
    const c2 = await connectRedis();
    assert.strictEqual(c1, c2, 'Subsequent connect calls must reuse existing client');
  });

  it('shuts down Redis client cleanly', async () => {
    await disconnectRedis();
    assert.strictEqual(getRedisClient(), null);

    const state = await getRedisState();
    assert.strictEqual(state.status, 'disconnected');
    assert.strictEqual(state.ready, false);
  });
});
