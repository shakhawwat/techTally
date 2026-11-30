import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { MessageTemplateModel } from '../message-template.model';
import { CommunicationRecordModel } from '../communication-record.model';
import { UserModel } from '../../auth/user.model';
import { TemplateEngine } from '../template.engine';
import { WhatsAppHelper } from '../whatsapp.helper';
import { SmsGatewayManager, MockSmsAdapter, UnconfiguredSmsAdapter } from '../sms-provider.adapter';
import {
  TemplateType,
  TemplateLanguage,
  CommunicationChannel,
  CommunicationStatus,
  CommunicationMessageType
} from '@techytally/contracts';

describe('Messaging, Templates & Communication History Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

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

    const regA = await AuthService.register(
      {
        email: `msg_owner_${rand}@example.com`,
        fullName: 'Messaging Owner A',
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
        name: 'Dhaka Super Mart',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Mirpur, Dhaka',
        phone: '01711223344'
      },
      userDocA!
    );
    businessAId = bizA.business.id;
  });

  after(async () => {
    SmsGatewayManager.setAdapter(new UnconfiguredSmsAdapter());
    await MessageTemplateModel.deleteMany({ businessPublicId: businessAId });
    await CommunicationRecordModel.deleteMany({ businessPublicId: businessAId });
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('TemplateEngine correctly substitutes placeholders and validates available keys', () => {
    const raw = 'প্রিয় {customer_name}, আপনার কাছে {business_name}-এর বকেয়া {amount_due} টাকা।';
    const placeholders = TemplateEngine.extractPlaceholders(raw);
    assert.deepStrictEqual(placeholders, ['customer_name', 'business_name', 'amount_due']);

    const rendered = TemplateEngine.render(raw, {
      customer_name: 'আব্দুর রহিম',
      business_name: 'ঢাকা সুপার মার্ট',
      amount_due: '৫,৪০০.০০'
    });
    assert.strictEqual(rendered, 'প্রিয় আব্দুর রহিম, আপনার কাছে ঢাকা সুপার মার্ট-এর বকেয়া ৫,৪০০.০০ টাকা।');

    // Missing optional variables are safely handled without throwing
    const partialRender = TemplateEngine.render(raw, {
      customer_name: 'করিম'
    });
    assert.ok(partialRender.includes('করিম'));
  });

  it('WhatsAppHelper generates safe share URLs and normalizes BD phone numbers', () => {
    const shareUrl = WhatsAppHelper.generateShareUrl(
      '01712345678',
      'আপনার বকেয়া ৫০০ টাকা'
    );
    assert.ok(shareUrl.startsWith('https://wa.me/8801712345678?text='));
    assert.ok(shareUrl.includes(encodeURIComponent('আপনার বকেয়া ৫০০ টাকা')));

    // International format
    const shareUrlIntl = WhatsAppHelper.generateShareUrl('+8801812345678', 'Test');
    assert.ok(shareUrlIntl.startsWith('https://wa.me/8801812345678?text=Test'));

    // Masking phone number
    const masked = WhatsAppHelper.maskPhoneNumber('01712345678');
    assert.strictEqual(masked, '017****5678');
  });

  it('Unconfigured SMS provider rejects dispatch with INTEGRATION_REQUIRED status', async () => {
    SmsGatewayManager.setAdapter(new UnconfiguredSmsAdapter());
    const isConfigured = await SmsGatewayManager.getAdapter().validateConfiguration();
    assert.strictEqual(isConfigured, false);

    const result = await SmsGatewayManager.getAdapter().sendMessage({
      recipientPhone: '01711223344',
      messageText: 'Test due reminder',
      businessId: businessAId
    });

    assert.strictEqual(result.success, false);
    assert.strictEqual(result.status, CommunicationStatus.FAILED);
    assert.strictEqual(result.errorCode, 'INTEGRATION_REQUIRED');
  });

  it('MockSmsAdapter dispatches successfully in test environment', async () => {
    const mockAdapter = new MockSmsAdapter();
    SmsGatewayManager.setAdapter(mockAdapter);

    const result = await SmsGatewayManager.getAdapter().sendMessage({
      recipientPhone: '01711223344',
      messageText: 'Automated test message',
      businessId: businessAId
    });

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.status, CommunicationStatus.SENT_TO_PROVIDER);
    assert.ok(result.providerMessageId?.startsWith('mock_msg_'));
    assert.strictEqual(mockAdapter.sentMessages.length, 1);
  });

  it('Provisions starter Bengali and English templates automatically on first access', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}/message-templates`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    assert.strictEqual(res.status, 200);
    const json: any = await res.json();
    assert.strictEqual(json.success, true);
    assert.ok(json.data.length >= 8); // At least 8 starter templates

    // Check presence of Bengali reminder template
    const bnReminder = json.data.find(
      (t: any) => t.templateType === TemplateType.PAYMENT_DUE_REMINDER && t.language === TemplateLanguage.BN
    );
    assert.ok(bnReminder);
    assert.strictEqual(bnReminder.isSystemDefault, true);
    assert.ok(bnReminder.content.includes('{customer_name}'));
  });

  it('Creates, retrieves, and updates custom messaging templates', async () => {
    // Create custom template
    const createRes = await fetch(`${baseUrl}/businesses/${businessAId}/message-templates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        name: 'Custom VIP Reminder',
        content: 'সম্মানিত VIP গ্রাহক {customer_name}, আপনার বকেয়া {amount_due} টাকা অতি দ্রুত পরিশোধ করুন।',
        templateType: TemplateType.PAYMENT_DUE_REMINDER,
        language: TemplateLanguage.BN
      })
    });
    assert.strictEqual(createRes.status, 201);
    const createJson: any = await createRes.json();
    const templateId = createJson.data.id;
    assert.ok(templateId.startsWith('tmpl_'));
    assert.strictEqual(createJson.data.isSystemDefault, false);

    // Update custom template
    const updateRes = await fetch(`${baseUrl}/businesses/${businessAId}/message-templates/${templateId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        name: 'Custom VIP Reminder Updated'
      })
    });
    assert.strictEqual(updateRes.status, 200);
    const updateJson: any = await updateRes.json();
    assert.strictEqual(updateJson.data.name, 'Custom VIP Reminder Updated');
  });

  it('Records and queries communication history audit logs with non-conflated statuses', async () => {
    // Manually record a WhatsApp share link communication
    const shareRes = await fetch(`${baseUrl}/businesses/${businessAId}/communications/share-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        contactId: 'cnt_sample_123',
        recipientPhone: '01712345678',
        messageContent: 'আপনার বকেয়া ৩,০০০ টাকা পরিশোধের জন্য অনুরোধ করা হচ্ছে।'
      })
    });
    assert.strictEqual(shareRes.status, 200);
    const shareJson: any = await shareRes.json();
    assert.ok(shareJson.data.shareUrl.startsWith('https://wa.me/'));
    assert.ok(shareJson.data.communicationId.startsWith('comm_'));

    // Query communication history
    const historyRes = await fetch(`${baseUrl}/businesses/${businessAId}/communications`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    assert.strictEqual(historyRes.status, 200);
    const historyJson: any = await historyRes.json();
    assert.strictEqual(historyJson.success, true);
    assert.ok(historyJson.data.length >= 1);

    const record = historyJson.data.find((c: any) => c.id === shareJson.data.communicationId);
    assert.ok(record);
    assert.strictEqual(record.channel, CommunicationChannel.WHATSAPP);
    assert.strictEqual(record.status, CommunicationStatus.PREPARED);
    assert.strictEqual(record.messageType, CommunicationMessageType.REMINDER);
  });
});
