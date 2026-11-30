import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { BusinessSettingsModel } from '../business-settings.model';
import { UserModel } from '../../auth/user.model';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import { BusinessRole, ReminderChannel } from '@techytally/contracts';

describe('Business Settings & Preferences Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

  let viewerTokenA = '';
  let viewerUserAId = '';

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

    const rand = Math.floor(Math.random() * 899999 + 100000);

    // 1. Owner
    const regOwner = await AuthService.register(
      {
        email: `settings_owner_${rand}@example.com`,
        fullName: 'Settings Owner',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerUserAId = regOwner.user.id;
    ownerTokenA = regOwner.accessToken;
    const userDocOwner = await UserModel.findOne({ publicId: ownerUserAId });

    const bizA = await BusinessService.createBusiness(
      {
        name: 'Settings Test Business',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Uttara, Dhaka',
        phone: '01711223388'
      },
      userDocOwner!
    );
    businessAId = bizA.business.id;

    // 2. Viewer member in Business A
    const regViewer = await AuthService.register(
      {
        email: `settings_viewer_${rand}@example.com`,
        fullName: 'Settings Viewer',
        password: 'Password123!',
        preferredLanguage: 'en'
      },
      {}
    );
    viewerUserAId = regViewer.user.id;
    viewerTokenA = regViewer.accessToken;
    const userDocViewer = await UserModel.findOne({ publicId: viewerUserAId });
    const bizDocA = await BusinessModel.findOne({ publicId: businessAId });
    await BusinessMembershipModel.create({
      businessId: bizDocA!._id,
      businessPublicId: businessAId,
      userId: userDocViewer!._id,
      userPublicId: viewerUserAId,
      role: BusinessRole.VIEWER
    });
  });

  after(async () => {
    await BusinessSettingsModel.deleteMany({ businessPublicId: businessAId });
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('Retrieves and initializes default business settings on first access', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}/settings`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });

    assert.strictEqual(res.status, 200);
    const json: any = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.businessId, businessAId);
    assert.strictEqual(json.data.preferredLanguage, 'bn');
    assert.strictEqual(json.data.businessTimezone, 'Asia/Dhaka');
    assert.strictEqual(json.data.preferredCurrency, 'BDT');
    assert.strictEqual(json.data.reminderPreferences.defaultChannel, ReminderChannel.SMS);
    assert.strictEqual(json.data.backupPreferences.autoBackupEnabled, false);
  });

  it('Allows owner to update preferences and persists updates', async () => {
    const patchRes = await fetch(`${baseUrl}/businesses/${businessAId}/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        preferredLanguage: 'en',
        businessTimezone: 'UTC',
        reminderPreferences: {
          enabled: true,
          minimumDueAmountMinor: 10000,
          reminderFrequencyDays: 14
        },
        messagingPreferences: {
          smsProvider: 'CUSTOM',
          senderId: 'TECHYTALLY',
          includeBusinessPhone: true
        },
        backupPreferences: {
          autoBackupEnabled: true,
          retentionDays: 60
        }
      })
    });

    assert.strictEqual(patchRes.status, 200);
    const json: any = await patchRes.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.preferredLanguage, 'en');
    assert.strictEqual(json.data.businessTimezone, 'UTC');
    assert.strictEqual(json.data.reminderPreferences.enabled, true);
    assert.strictEqual(json.data.reminderPreferences.minimumDueAmountMinor, 10000);
    assert.strictEqual(json.data.reminderPreferences.reminderFrequencyDays, 14);
    assert.strictEqual(json.data.messagingPreferences.smsProvider, 'CUSTOM');
    assert.strictEqual(json.data.messagingPreferences.senderId, 'TECHYTALLY');
    assert.strictEqual(json.data.backupPreferences.autoBackupEnabled, true);
    assert.strictEqual(json.data.backupPreferences.retentionDays, 60);
  });

  it('Rejects invalid language setting or negative minimum due amount', async () => {
    const resBadLang = await fetch(`${baseUrl}/businesses/${businessAId}/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        preferredLanguage: 'fr' // Only bn and en supported
      })
    });
    assert.strictEqual(resBadLang.status, 400);

    const resBadDue = await fetch(`${baseUrl}/businesses/${businessAId}/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        reminderPreferences: {
          minimumDueAmountMinor: -500
        }
      })
    });
    assert.strictEqual(resBadDue.status, 400);
  });

  it('Enforces RBAC: Viewer cannot modify business settings (HTTP 403 Forbidden)', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${viewerTokenA}`
      },
      body: JSON.stringify({
        preferredLanguage: 'bn'
      })
    });
    assert.strictEqual(res.status, 403);
  });
});
