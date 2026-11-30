import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { UserModel } from '../../auth/user.model';
import { SessionModel } from '../../auth/session.model';
import { BusinessModel } from '../business.model';
import { BusinessMembershipModel } from '../membership.model';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../business.service';
import { BusinessRole } from '@techytally/contracts';

describe('Multi-Tenant Isolation & Role Authorization Security', () => {
  let server: Server;
  let baseUrl: string;

  let userAToken = '';
  let userBToken = '';
  let userBId = '';
  let businessAId = '';
  let businessBId = '';

  const cleanupUserIds: string[] = [];
  const cleanupBusinessIds: string[] = [];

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

    // 1. Create User A and Business A
    const regA = await AuthService.register(
      {
        fullName: 'Tenant A User',
        email: `tenant_a_${Date.now()}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    userAToken = regA.accessToken;
    cleanupUserIds.push(regA.user.id);

    const userADoc = (await UserModel.findOne({ publicId: regA.user.id }))!;
    const bizAResult = await BusinessService.createBusiness(
      { name: 'Business Alpha', businessType: 'Wholesale' },
      userADoc
    );
    businessAId = bizAResult.business.id;
    cleanupBusinessIds.push(businessAId);

    // 2. Create User B and Business B
    const regB = await AuthService.register(
      {
        fullName: 'Tenant B User',
        email: `tenant_b_${Date.now()}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    userBToken = regB.accessToken;
    userBId = regB.user.id;
    cleanupUserIds.push(userBId);

    const userBDoc = (await UserModel.findOne({ publicId: userBId }))!;
    const bizBResult = await BusinessService.createBusiness(
      { name: 'Business Beta', businessType: 'Retail' },
      userBDoc
    );
    businessBId = bizBResult.business.id;
    cleanupBusinessIds.push(businessBId);
  });

  after(async () => {
    if (cleanupBusinessIds.length > 0) {
      await BusinessModel.deleteMany({ publicId: { $in: cleanupBusinessIds } });
      await BusinessMembershipModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    }
    if (cleanupUserIds.length > 0) {
      await UserModel.deleteMany({ publicId: { $in: cleanupUserIds } });
      await SessionModel.deleteMany({ userPublicId: { $in: cleanupUserIds } });
    }
    await disconnectDatabase();
    await disconnectRedis();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('allows User A to access Business A', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.id, businessAId);
  });

  it('allows User B to access Business B', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessBId}`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.id, businessBId);
  });

  it('rejects User A attempting to read Business B with 403 Forbidden', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessBId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'TENANT_ACCESS_DENIED');
  });

  it('rejects User B attempting to update Business A with 403 Forbidden', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`
      },
      body: JSON.stringify({ name: 'Hostile Takeover Name' })
    });
    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'TENANT_ACCESS_DENIED');
  });

  it('rejects unauthenticated requests to business endpoints with 401 Unauthorized', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}`);
    assert.strictEqual(res.status, 401);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'UNAUTHORIZED');
  });

  it('rejects access when membership is suspended', async () => {
    // Suspend User B's membership in Business B
    await BusinessMembershipModel.updateOne(
      { businessPublicId: businessBId, userPublicId: userBId },
      { status: 'suspended' }
    );

    const res = await fetch(`${baseUrl}/businesses/${businessBId}`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });

    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'MEMBERSHIP_SUSPENDED');

    // Restore active status
    await BusinessMembershipModel.updateOne(
      { businessPublicId: businessBId, userPublicId: userBId },
      { status: 'active' }
    );
  });

  it('rejects modifications when user role lacks required permission (Viewer role check)', async () => {
    // Add User B to Business A as a VIEWER
    const userBDoc = (await UserModel.findOne({ publicId: userBId }))!;
    const bizADoc = (await BusinessModel.findOne({ publicId: businessAId }))!;

    await BusinessMembershipModel.create({
      businessId: bizADoc._id,
      businessPublicId: businessAId,
      userId: userBDoc._id,
      userPublicId: userBId,
      role: BusinessRole.VIEWER,
      status: 'active'
    });

    // 1. User B can view Business A as VIEWER
    const viewRes = await fetch(`${baseUrl}/businesses/${businessAId}`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    assert.strictEqual(viewRes.status, 200);

    // 2. User B CANNOT update Business A as VIEWER (needs BUSINESS_MANAGE)
    const updateRes = await fetch(`${baseUrl}/businesses/${businessAId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`
      },
      body: JSON.stringify({ name: 'Unauthorized Viewer Update' })
    });
    assert.strictEqual(updateRes.status, 403);
    const updateBody = (await updateRes.json()) as any;
    assert.strictEqual(updateBody.success, false);
    assert.strictEqual(updateBody.error.code, 'INSUFFICIENT_PERMISSIONS');
  });

  it('rejects business ID tampering via headers or parameters', async () => {
    // Attempt to access Business B while passing Business A header or vice-versa
    const res = await fetch(`${baseUrl}/businesses/${businessBId}`, {
      headers: {
        Authorization: `Bearer ${userAToken}`,
        'x-business-id': businessAId // Tamper attempt
      }
    });

    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'TENANT_ACCESS_DENIED');
  });
});
