import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase, withTransaction } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { UserModel } from '../../auth/user.model';
import { SessionModel } from '../../auth/session.model';
import { BusinessModel } from '../business.model';
import { BusinessMembershipModel } from '../membership.model';
import { AuthService } from '../../auth/auth.service';
import { BusinessRole, BusinessPermission } from '@techytally/contracts';

describe('Business Management API', () => {
  let server: Server;
  let baseUrl: string;

  let ownerToken = '';
  let ownerPublicId = '';
  const createdUserIds: string[] = [];
  const createdBusinessIds: string[] = [];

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

    // Create owner user
    const regResult = await AuthService.register(
      {
        fullName: 'Business Owner',
        email: `biz_owner_${Date.now()}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerToken = regResult.accessToken;
    ownerPublicId = regResult.user.id;
    createdUserIds.push(ownerPublicId);
  });

  after(async () => {
    // Clean up test data
    if (createdBusinessIds.length > 0) {
      await BusinessModel.deleteMany({ publicId: { $in: createdBusinessIds } });
      await BusinessMembershipModel.deleteMany({ businessPublicId: { $in: createdBusinessIds } });
    }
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

  it('creates a business and atomically establishes owner membership', async () => {
    const res = await fetch(`${baseUrl}/businesses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`
      },
      body: JSON.stringify({
        name: 'Dhaka Tech Traders',
        businessType: 'Retail Electronics',
        category: 'Electronics',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        preferredLanguage: 'bn'
      })
    });

    assert.strictEqual(res.status, 201);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.ok(body.data.business.id.startsWith('biz_'));
    assert.strictEqual(body.data.business.name, 'Dhaka Tech Traders');
    assert.strictEqual(body.data.business.ownerUserId, ownerPublicId);
    assert.strictEqual(body.data.business.currency, 'BDT');
    assert.strictEqual(body.data.business.status, 'active');

    // Verify membership was created in same transaction
    assert.strictEqual(body.data.membership.role, BusinessRole.OWNER);
    assert.strictEqual(body.data.membership.userId, ownerPublicId);
    assert.strictEqual(body.data.membership.status, 'active');
    assert.ok(body.data.membership.permissions.includes(BusinessPermission.BUSINESS_MANAGE));

    createdBusinessIds.push(body.data.business.id);
  });

  it('rolls back atomically if business creation fails midway', async () => {
    const tempBizId = `biz_fail_${Date.now()}`;

    await assert.rejects(
      async () => {
        await withTransaction(async (session) => {
          await BusinessModel.create(
            [
              {
                publicId: tempBizId,
                name: 'Doomed Business',
                businessType: 'Service',
                ownerUserId: (await UserModel.findOne({ publicId: ownerPublicId }))!._id,
                ownerUserPublicId: ownerPublicId,
                status: 'active'
              }
            ],
            { session }
          );

          // Simulate unhandled failure before membership creation
          throw new Error('SIMULATED_TRANSACTION_ABORT');
        });
      },
      /SIMULATED_TRANSACTION_ABORT/
    );

    // Verify business was rolled back and does not exist
    const biz = await BusinessModel.findOne({ publicId: tempBizId });
    assert.strictEqual(biz, null, 'Rolled back business must not exist');
  });

  it('lists only businesses associated with the authenticated user', async () => {
    const res = await fetch(`${baseUrl}/businesses`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data.items));
    assert.ok(body.data.items.length >= 1);
    assert.strictEqual(body.data.items[0].id, createdBusinessIds[0]);
  });

  it('retrieves business details for an authorized member', async () => {
    const businessId = createdBusinessIds[0];
    const res = await fetch(`${baseUrl}/businesses/${businessId}`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.id, businessId);
    assert.strictEqual(body.data.name, 'Dhaka Tech Traders');
  });

  it('updates permitted business details while protecting immutable fields', async () => {
    const businessId = createdBusinessIds[0];
    const res = await fetch(`${baseUrl}/businesses/${businessId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`
      },
      body: JSON.stringify({
        name: 'Dhaka Tech Solutions Ltd',
        category: 'IT Hardware',
        ownerUserId: 'usr_malicious_takeover', // Attempt to hijack ownership
        status: 'suspended' // Attempt to modify internal status
      })
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.name, 'Dhaka Tech Solutions Ltd');
    assert.strictEqual(body.data.category, 'IT Hardware');
    assert.strictEqual(body.data.ownerUserId, ownerPublicId, 'ownerUserId must remain unchanged');
    assert.strictEqual(body.data.status, 'active', 'status must remain unchanged');
  });

  it('GET /businesses/:businessId/members/me returns current user permissions', async () => {
    const businessId = createdBusinessIds[0];
    const res = await fetch(`${baseUrl}/businesses/${businessId}/members/me`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });

    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.role, BusinessRole.OWNER);
    assert.strictEqual(body.data.businessId, businessId);
    assert.strictEqual(body.data.userId, ownerPublicId);
    assert.ok(body.data.permissions.includes(BusinessPermission.BUSINESS_MANAGE));
    assert.ok(body.data.permissions.includes(BusinessPermission.BUSINESS_VIEW));
  });
});
