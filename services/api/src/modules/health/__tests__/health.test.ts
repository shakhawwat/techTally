import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';

describe('Health & Readiness Endpoints', () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (typeof addr === 'object' && addr !== null) {
          baseUrl = `http://127.0.0.1:${addr.port}/api/v1/health`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await disconnectDatabase();
    await disconnectRedis();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('GET /api/v1/health/live returns HTTP 200 process liveness', async () => {
    const res = await fetch(`${baseUrl}/live`);
    assert.strictEqual(res.status, 200);

    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.status, 'ok');
    assert.strictEqual(body.data.service, 'techytally-api');
    assert.strictEqual(typeof body.data.uptimeSeconds, 'number');
  });

  it('GET /api/v1/health/ready returns HTTP 503 when MongoDB is disconnected', async () => {
    await disconnectDatabase();

    const res = await fetch(`${baseUrl}/ready`);
    assert.strictEqual(res.status, 503, 'Readiness probe must return 503 when primary DB is unavailable');

    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.data.ready, false);
    assert.strictEqual(body.data.dependencies.database.ready, false);
  });

  it('GET /api/v1/health/ready returns HTTP 200 when MongoDB is connected', async () => {
    await connectDatabase();
    await connectRedis();

    const res = await fetch(`${baseUrl}/ready`);
    assert.strictEqual(res.status, 200, 'Readiness probe must return 200 when database is ready');

    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.ready, true);
    assert.strictEqual(body.data.status, 'ok');
    assert.strictEqual(body.data.dependencies.database.ready, true);
    assert.strictEqual(body.data.dependencies.redis.ready, true);
  });

  it('GET /api/v1/health returns detailed component health without leaking secrets', async () => {
    const res = await fetch(`${baseUrl}`);
    assert.strictEqual(res.status, 200);

    const text = await res.text();
    // Verify security hygiene: No credentials or internal passwords in response
    assert.ok(!text.includes('secret'));
    assert.ok(!text.includes('password'));

    const body = JSON.parse(text);
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.components.httpServer, 'healthy');
    assert.strictEqual(body.data.components.database.status, 'connected');
    assert.strictEqual(body.data.components.database.replicaSet, 'rs0');
    assert.strictEqual(body.data.components.redis.status, 'connected');
    assert.strictEqual(body.data.components.redis.ready, true);
  });
});
