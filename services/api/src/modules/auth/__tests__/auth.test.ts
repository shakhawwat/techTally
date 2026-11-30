import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { UserModel } from '../user.model';
import { SessionModel } from '../session.model';
import { env } from '../../../config/env';

describe('Authentication & Session Lifecycle API', () => {
  let server: Server;
  let baseUrl: string;
  const createdUserIds: string[] = [];

  const testEmail = `auth_test_${Date.now()}@example.com`;
  const testPassword = 'StrongPassword123!';
  let accessToken = '';
  let refreshToken = '';

  before(async () => {
    await connectDatabase();
    await connectRedis();

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (typeof addr === 'object' && addr !== null) {
          baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    // Clean up created test users and sessions
    if (createdUserIds.length > 0) {
      await UserModel.deleteMany({ publicId: { $in: createdUserIds } });
      await SessionModel.deleteMany({ userPublicId: { $in: createdUserIds } });
    }
    await disconnectDatabase();
    await disconnectRedis();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('rejects registration with invalid email format', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test User',
        email: 'invalid-email-format',
        password: testPassword
      })
    });

    assert.strictEqual(res.status, 400);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'VALIDATION_ERROR');
  });

  it('rejects registration with weak password (missing numbers/symbols)', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test User',
        email: `weakpass_${Date.now()}@example.com`,
        password: 'weakpasswordonlyletters'
      })
    });

    assert.strictEqual(res.status, 400);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'VALIDATION_ERROR');
  });

  it('registers a new user successfully and issues credentials', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Sharlok Holmes',
        email: testEmail,
        password: testPassword,
        preferredLanguage: 'bn'
      })
    });

    assert.strictEqual(res.status, 201);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.ok(body.data.user.id.startsWith('usr_'));
    assert.strictEqual(body.data.user.email, testEmail);
    assert.strictEqual(body.data.user.preferredLanguage, 'bn');
    assert.strictEqual(body.data.tokenType, 'Bearer');
    assert.ok(body.data.accessToken);
    assert.ok(body.data.refreshToken);
    assert.ok(!('passwordHash' in body.data.user), 'passwordHash must never be exposed');

    createdUserIds.push(body.data.user.id);
    accessToken = body.data.accessToken;
    refreshToken = body.data.refreshToken;
  });

  it('rejects duplicate user registration with 409 Conflict', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Duplicate User',
        email: testEmail.toUpperCase(), // Test case-insensitive normalization
        password: testPassword
      })
    });

    assert.strictEqual(res.status, 409);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'EMAIL_ALREADY_EXISTS');
  });

  it('authenticates user with correct credentials', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword
      })
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.user.email, testEmail);
    assert.ok(body.data.accessToken);
    assert.ok(body.data.refreshToken);

    // Update tokens with newly logged in session
    accessToken = body.data.accessToken;
    refreshToken = body.data.refreshToken;
  });

  it('rejects login with incorrect password with generic error', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'WrongPassword999!'
      })
    });

    assert.strictEqual(res.status, 401);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rejects login for non-existent account with anti-enumeration generic error', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nobody_exists_12345@example.com',
        password: testPassword
      })
    });

    assert.strictEqual(res.status, 401);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'INVALID_CREDENTIALS');
  });

  it('GET /api/v1/me returns authenticated user profile', async () => {
    const res = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.email, testEmail);
    assert.strictEqual(body.data.fullName, 'Sharlok Holmes');
  });

  it('GET /api/v1/me rejects unauthenticated request with 401', async () => {
    const res = await fetch(`${baseUrl}/me`);
    assert.strictEqual(res.status, 401);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'UNAUTHORIZED');
  });

  it('GET /api/v1/me rejects expired or forged token', async () => {
    // Create an expired token
    const forgedExpiredToken = jwt.sign(
      { sub: 'usr_fake', email: 'fake@example.com', type: 'access' },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '-1s', issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    );

    const res = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${forgedExpiredToken}` }
    });

    assert.strictEqual(res.status, 401);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'TOKEN_EXPIRED');
  });

  it('rotates refresh token and returns new valid credentials', async () => {
    const oldRefreshToken = refreshToken;

    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefreshToken })
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.ok(body.data.accessToken);
    assert.ok(body.data.refreshToken);
    assert.notStrictEqual(body.data.refreshToken, oldRefreshToken, 'Refresh token must be rotated');

    // Save rotated credentials
    accessToken = body.data.accessToken;
    refreshToken = body.data.refreshToken;
  });

  it('triggers REUSE DETECTION and invalidates session family if old refresh token is replayed', async () => {
    // Replay the previously rotated token
    // We want the old session id before rotation: let's query the revoked session
    const revokedSession = await SessionModel.findOne({
      userPublicId: createdUserIds[0],
      isRevoked: true,
      revocationReason: 'ROTATED'
    });

    assert.ok(revokedSession, 'Must have a revoked session from rotation');

    // Create a replayed token with the revoked session publicId
    const replayedToken = `rt_${revokedSession.publicId}_${crypto.randomBytes(32).toString('hex')}`;

    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: replayedToken })
    });

    assert.strictEqual(res.status, 401);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'TOKEN_REUSE_DETECTED');

    // Verify all sessions in that family have been revoked
    const activeSessionsInFamily = await SessionModel.find({
      familyId: revokedSession.familyId,
      isRevoked: false
    });
    assert.strictEqual(activeSessionsInFamily.length, 0, 'All sessions in family must be revoked on reuse');
  });

  it('logs out and revokes active session', async () => {
    // Log in again to get fresh session
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    const loginBody = (await loginRes.json()) as any;
    const currentRefresh = loginBody.data.refreshToken;
    const currentAccess = loginBody.data.accessToken;

    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentAccess}`
      },
      body: JSON.stringify({ refreshToken: currentRefresh })
    });

    assert.strictEqual(logoutRes.status, 200);

    // Verify refresh with that token now fails
    const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: currentRefresh })
    });
    assert.strictEqual(refreshRes.status, 401);
  });

  it('POST /auth/logout-all revokes all sessions across devices', async () => {
    // Create two separate sessions
    const s1 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    const s1Body = (await s1.json()) as any;

    const s2 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    const s2Body = (await s2.json()) as any;

    // Issue logout-all
    const logoutAllRes = await fetch(`${baseUrl}/auth/logout-all`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${s1Body.data.accessToken}` }
    });

    assert.strictEqual(logoutAllRes.status, 200);

    // Both refresh tokens must now be rejected
    const r1 = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: s1Body.data.refreshToken })
    });
    const r2 = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: s2Body.data.refreshToken })
    });

    assert.strictEqual(r1.status, 401);
    assert.strictEqual(r2.status, 401);
  });
});
