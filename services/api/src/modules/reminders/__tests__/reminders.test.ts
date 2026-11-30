import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { ContactService } from '../../contacts/contact.service';
import { AccountingService } from '../../accounting/accounting.service';
import { KhataService } from '../../khata/khata.service';
import { CustomerReminderModel } from '../customer-reminder.model';
import { GroupReminderCampaignModel } from '../group-campaign.model';
import { CommunicationRecordModel } from '../../messaging/communication-record.model';
import { UserModel } from '../../auth/user.model';
import { SmsGatewayManager, MockSmsAdapter, UnconfiguredSmsAdapter } from '../../messaging/sms-provider.adapter';
import {
  ContactType,
  ReminderChannel,
  ReminderStatus
} from '@techytally/contracts';

describe('Customer Due Reminders & Group Campaigns Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

  let ownerTokenB = '';
  let businessBId = '';

  let contactDebtorAId = '';
  let contactSettledAId = '';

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

    // Business A
    const regA = await AuthService.register(
      {
        email: `rem_owner_a_${rand}@example.com`,
        fullName: 'Reminder Owner A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerUserAId = regA.user.id;
    ownerTokenA = regA.accessToken;
    const userDocA = await UserModel.findOne({ publicId: ownerUserAId });
    const bizA = await BusinessService.createBusiness(
      {
        name: 'Techy Reminder Store A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Dhaka',
        phone: '01711223344'
      },
      userDocA!
    );
    businessAId = bizA.business.id;
    await AccountingService.provisionDefaultAccounts(businessAId);

    // Business B
    const regB = await AuthService.register(
      {
        email: `rem_owner_b_${rand}@example.com`,
        fullName: 'Reminder Owner B',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerTokenB = regB.accessToken;
    const userDocB = await UserModel.findOne({ publicId: regB.user.id });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'Techy Reminder Store B',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Sylhet',
        phone: '01711223355'
      },
      userDocB!
    );
    businessBId = bizB.business.id;
    await AccountingService.provisionDefaultAccounts(businessBId);

    // 1. Create Debtor in Business A with 4,500 BDT receivable (450,000 minor)
    const debtorA = await ContactService.createContact(
      businessAId,
      {
        contactType: ContactType.CUSTOMER,
        displayName: 'Kamal Hasan',
        phone: '01812345678'
      },
      ownerUserAId
    );
    contactDebtorAId = debtorA.id;
    await KhataService.recordOpeningBalance(
      businessAId,
      {
        contactId: debtorA.id,
        balanceType: 'RECEIVABLE',
        amountMinor: 450000
      },
      ownerUserAId
    );

    // 2. Create Settled Contact in Business A with 0 due
    const settledA = await ContactService.createContact(
      businessAId,
      {
        contactType: ContactType.CUSTOMER,
        displayName: 'Salma Khatun',
        phone: '01912345678'
      },
      ownerUserAId
    );
    contactSettledAId = settledA.id;

    // 3. Create Debtor in Business B
    const debtorB = await ContactService.createContact(
      businessBId,
      {
        contactType: ContactType.CUSTOMER,
        displayName: 'Karim Uddin',
        phone: '01612345678'
      },
      regB.user.id
    );
    await KhataService.recordOpeningBalance(
      businessBId,
      {
        contactId: debtorB.id,
        balanceType: 'RECEIVABLE',
        amountMinor: 100000
      },
      regB.user.id
    );
  });

  after(async () => {
    SmsGatewayManager.setAdapter(new UnconfiguredSmsAdapter());
    await CustomerReminderModel.deleteMany({ businessPublicId: { $in: [businessAId, businessBId] } });
    await GroupReminderCampaignModel.deleteMany({ businessPublicId: { $in: [businessAId, businessBId] } });
    await CommunicationRecordModel.deleteMany({ businessPublicId: { $in: [businessAId, businessBId] } });
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('Previews reminders deriving authoritative live Khata receivable balances', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}/reminders/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        channel: ReminderChannel.WHATSAPP
      })
    });

    assert.strictEqual(res.status, 200);
    const json: any = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.totalEligibleRecipients, 1);
    assert.strictEqual(json.data.totalReceivableMinor, 450000);

    const debtorRecipient = json.data.recipients.find((r: any) => r.contactId === contactDebtorAId);
    assert.ok(debtorRecipient);
    assert.strictEqual(debtorRecipient.isEligible, true);
    assert.strictEqual(debtorRecipient.receivableDueMinor, 450000);
    assert.ok(debtorRecipient.whatsappShareUrl.startsWith('https://wa.me/'));
    assert.ok(debtorRecipient.renderedMessage.includes('Kamal Hasan'));

    // Settled contact must be ineligible
    const settledRecipient = json.data.recipients.find((r: any) => r.contactId === contactSettledAId);
    assert.ok(settledRecipient);
    assert.strictEqual(settledRecipient.isEligible, false);
    assert.ok(settledRecipient.ineligibilityReason.includes('SETTLED_DEBT'));
  });

  it('Rejects reminder creation for contacts with zero or settled due balance (SETTLED_DEBT_NO_DUE)', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        contactId: contactSettledAId,
        channel: ReminderChannel.SMS
      })
    });

    assert.strictEqual(res.status, 400);
    const json: any = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.message.includes('SETTLED_DEBT_NO_DUE'));
  });

  it('Returns HTTP 503 INTEGRATION_REQUIRED when sending SMS without configured gateway', async () => {
    SmsGatewayManager.setAdapter(new UnconfiguredSmsAdapter());

    const res = await fetch(`${baseUrl}/businesses/${businessAId}/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        contactId: contactDebtorAId,
        channel: ReminderChannel.SMS
      })
    });

    assert.strictEqual(res.status, 503);
    const json: any = await res.json();
    assert.strictEqual(json.success, false);
    assert.strictEqual(json.error.code, 'INTEGRATION_REQUIRED');
  });

  it('Sends single SMS reminder successfully when MockSmsAdapter is installed', async () => {
    const mockAdapter = new MockSmsAdapter();
    SmsGatewayManager.setAdapter(mockAdapter);

    const res = await fetch(`${baseUrl}/businesses/${businessAId}/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        contactId: contactDebtorAId,
        channel: ReminderChannel.SMS
      })
    });

    assert.strictEqual(res.status, 201);
    const json: any = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.status, ReminderStatus.SENT_TO_PROVIDER);
    assert.strictEqual(json.data.outstandingAmountMinor, 450000);
    assert.strictEqual(mockAdapter.sentMessages.length, 1);
  });

  it('Creates and executes a group due reminder campaign with batch limiting', async () => {
    const mockAdapter = new MockSmsAdapter();
    SmsGatewayManager.setAdapter(mockAdapter);

    const res = await fetch(`${baseUrl}/businesses/${businessAId}/reminders/group`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        name: 'Weekly Due Collection Drive',
        channel: ReminderChannel.SMS,
        minDueMinor: 100000 // >= 1,000 BDT
      })
    });

    assert.strictEqual(res.status, 201);
    const json: any = await res.json();
    assert.strictEqual(json.success, true);
    assert.ok(json.data.id.startsWith('cmp_'));
    assert.strictEqual(json.data.totalRecipients, 1);
    assert.strictEqual(json.data.sentCount, 1);
    assert.strictEqual(json.data.status, 'COMPLETED');
  });

  it('Enforces strict multi-tenant isolation: Business B cannot send reminders for Business A contacts', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessBId}/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenB}`
      },
      body: JSON.stringify({
        contactId: contactDebtorAId, // Belongs to Business A
        channel: ReminderChannel.WHATSAPP
      })
    });

    assert.strictEqual(res.status, 400);
    const json: any = await res.json();
    assert.ok(json.error.message.includes('CONTACT_NOT_FOUND'));
  });
});
