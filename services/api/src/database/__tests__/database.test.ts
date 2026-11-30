import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import {
  connectDatabase,
  disconnectDatabase,
  getDatabaseState,
  withTransaction,
  maskMongoUri
} from '../connection';

describe('MongoDB Connection & Transaction Architecture', () => {
  before(async () => {
    // Ensure clean state before tests
    await disconnectDatabase();
  });

  after(async () => {
    // Ensure clean state after tests
    await disconnectDatabase();
  });

  it('masks credentials safely in URIs', () => {
    const raw = 'mongodb://app_user:secret_password@127.0.0.1:27019/techytally_dev?authSource=admin';
    const masked = maskMongoUri(raw);
    assert.ok(!masked.includes('secret_password'), 'URI must not contain raw password');
    assert.ok(masked.includes('***:***@'), 'URI should contain masked credentials indicator');
    assert.ok(masked.includes('techytally_dev'), 'URI should retain database path');
  });

  it('fails gracefully on invalid connection configuration without unhandled crash', async () => {
    // Attempt connecting to a non-existent port with small timeout and 1 retry
    await assert.rejects(
      async () => {
        await connectDatabase({
          uri: 'mongodb://127.0.0.1:29999/invalid_test?directConnection=true',
          maxRetries: 1,
          serverSelectionTimeoutMS: 500,
          connectTimeoutMS: 500
        });
      },
      (err: Error) => {
        assert.ok(err.message.includes('Failed to connect to MongoDB'));
        return true;
      }
    );

    const state = await getDatabaseState();
    assert.strictEqual(state.status, 'error');
    assert.strictEqual(state.connected, false);
  });

  it('connects successfully to local MongoDB replica set', async () => {
    const conn = await connectDatabase();
    assert.ok(conn, 'Mongoose connection instance should be returned');
    assert.strictEqual(mongoose.connection.readyState, 1, 'Mongoose should be in connected state');

    const state = await getDatabaseState();
    assert.strictEqual(state.status, 'connected');
    assert.strictEqual(state.connected, true);
    assert.strictEqual(state.isReplicaSet, true);
    assert.strictEqual(state.replicaSetName, 'rs0');
    assert.strictEqual(typeof state.pingMs, 'number');
  });

  it('re-uses existing connection on subsequent connect calls', async () => {
    const conn1 = await connectDatabase();
    const conn2 = await connectDatabase();
    assert.strictEqual(conn1, conn2, 'Subsequent connect calls should return cached connection');
  });

  it('executes and commits a multi-document ACID transaction', async () => {
    const tempColName = `_test_tx_commit_${Date.now()}`;
    const db = mongoose.connection.db;
    assert.ok(db, 'Active database connection required');
    await db.createCollection(tempColName);
    const col = db.collection(tempColName);

    try {
      const result = await withTransaction(async (session) => {
        await col.insertOne({ key: 'tx_entry_1', val: 100 }, { session });
        await col.insertOne({ key: 'tx_entry_2', val: 200 }, { session });
        return { success: true };
      });

      assert.deepStrictEqual(result, { success: true });
      const count = await col.countDocuments();
      assert.strictEqual(count, 2, 'Committed documents must persist');
    } finally {
      await col.drop();
    }
  });

  it('rolls back a multi-document ACID transaction on abort/error', async () => {
    const tempColName = `_test_tx_rollback_${Date.now()}`;
    const db = mongoose.connection.db;
    assert.ok(db, 'Active database connection required');
    await db.createCollection(tempColName);
    const col = db.collection(tempColName);

    try {
      await assert.rejects(
        async () => {
          await withTransaction(async (session) => {
            await col.insertOne({ key: 'rollback_entry', val: 50 }, { session });
            throw new Error('SIMULATED_TRANSACTION_FAILURE');
          });
        },
        /SIMULATED_TRANSACTION_FAILURE/
      );

      const count = await col.countDocuments();
      assert.strictEqual(count, 0, 'Rolled back documents must NOT persist');
    } finally {
      await col.drop();
    }
  });

  it('gracefully disconnects and updates state tracking', async () => {
    await disconnectDatabase();
    assert.strictEqual(mongoose.connection.readyState, 0);

    const state = await getDatabaseState();
    assert.strictEqual(state.status, 'disconnected');
    assert.strictEqual(state.connected, false);
  });
});
