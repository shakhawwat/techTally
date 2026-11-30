import {
  ReminderChannel,
  ReminderStatus,
  ReminderPublic,
  ReminderPreviewRequest,
  ReminderPreviewResponse,
  ReminderRecipientPreview,
  CreateReminderRequest,
  CreateGroupReminderCampaignRequest,
  GroupReminderCampaignPublic,
  TemplateType,
  CommunicationMessageType,
  CommunicationStatus,
  CommunicationChannel
} from '@techytally/contracts';
import { CustomerReminderModel, ICustomerReminderDocument } from './customer-reminder.model';
import { GroupReminderCampaignModel } from './group-campaign.model';
import { KhataService } from '../khata/khata.service';
import { ContactModel } from '../contacts/contact.model';
import { BusinessModel } from '../businesses/business.model';
import { MessagingService } from '../messaging/messaging.service';
import { TemplateEngine } from '../messaging/template.engine';
import { WhatsAppHelper } from '../messaging/whatsapp.helper';
import { SmsGatewayManager } from '../messaging/sms-provider.adapter';
import { Money } from '../../shared/money';

export class ReminderService {
  /**
   * Generates a read-only preview of reminders for single or group customers.
   * Does NOT dispatch any SMS or mutate customer records.
   */
  public static async previewReminders(
    businessPublicId: string,
    input: ReminderPreviewRequest
  ): Promise<ReminderPreviewResponse> {
    const business = await BusinessModel.findOne({ publicId: businessPublicId });
    if (!business) {
      throw new Error(`BUSINESS_NOT_FOUND: Business ${businessPublicId} not found.`);
    }

    const channel = input.channel || ReminderChannel.SMS;

    // 1. Resolve Template or message text
    let templateText: string;
    if (input.customMessage?.trim()) {
      TemplateEngine.validateContent(input.customMessage);
      templateText = input.customMessage.trim();
    } else if (input.templateId) {
      const tmpl = await MessagingService.getTemplateById(businessPublicId, input.templateId);
      templateText = tmpl.content;
    } else {
      await MessagingService.ensureStarterTemplates(businessPublicId);
      const tmpls = await MessagingService.listTemplates(businessPublicId, {
        type: TemplateType.FRIENDLY_PAYMENT_REMINDER
      });
      templateText =
        tmpls[0]?.content ||
        'প্রিয় {customer_name}, {business_name}-এ আপনার বকেয়া ৳{amount_due}। পরিশোধের অনুরোধ করছি।';
    }

    // 2. Fetch Target Contacts
    const contactFilter: Record<string, any> = {
      businessPublicId,
      status: 'active'
    };

    if (input.contactId) {
      contactFilter.publicId = input.contactId;
    } else if (input.selectedContactIds && input.selectedContactIds.length > 0) {
      contactFilter.publicId = { $in: input.selectedContactIds };
    }

    const contacts = await ContactModel.find(contactFilter);
    const recipients: ReminderRecipientPreview[] = [];
    let totalEligible = 0;
    let totalReceivable = 0;

    for (const c of contacts) {
      // 3. Revalidate live due from Khata subledger!
      const bal = await KhataService.getContactBalance(businessPublicId, c.publicId);
      const dueMinor = bal.receivableDue;

      let isEligible = true;
      let ineligibilityReason: string | undefined;

      if (dueMinor <= 0) {
        isEligible = false;
        ineligibilityReason = 'SETTLED_DEBT: Customer has zero outstanding due.';
      } else if (!c.phone || c.phone.trim().length < 8) {
        isEligible = false;
        ineligibilityReason = 'INVALID_PHONE: Customer has no valid phone number.';
      } else if (input.minDueMinor && dueMinor < input.minDueMinor) {
        isEligible = false;
        ineligibilityReason = `BELOW_MIN_DUE: Due is less than minimum filter.`;
      } else if (input.maxDueMinor && dueMinor > input.maxDueMinor) {
        isEligible = false;
        ineligibilityReason = `ABOVE_MAX_DUE: Due exceeds maximum filter.`;
      }

      const formattedDue = Money.formatMinorToDecimal(dueMinor);

      // Render personalized message
      const rendered = TemplateEngine.render(templateText, {
        business_name: business.name,
        customer_name: c.displayName,
        amount_due: formattedDue
      });

      let shareUrl: string | undefined;
      if (channel === ReminderChannel.WHATSAPP && c.phone) {
        shareUrl = WhatsAppHelper.generateShareUrl(c.phone, rendered);
      }

      if (isEligible) {
        totalEligible++;
        totalReceivable = Money.add(totalReceivable, dueMinor);
      }

      recipients.push({
        contactId: c.publicId,
        displayName: c.displayName,
        phone: c.phone || '',
        receivableDueMinor: dueMinor,
        formattedDue: `৳${formattedDue}`,
        renderedMessage: rendered,
        channel,
        isEligible,
        ineligibilityReason,
        whatsappShareUrl: shareUrl
      });
    }

    return {
      businessId: businessPublicId,
      totalEligibleRecipients: totalEligible,
      totalReceivableMinor: totalReceivable,
      formattedTotalReceivable: `৳${Money.formatMinorToDecimal(totalReceivable)}`,
      recipients,
      channel
    };
  }

  /**
   * Creates and dispatches or prepares a single customer reminder.
   */
  public static async createReminder(
    businessPublicId: string,
    userPublicId: string,
    input: CreateReminderRequest
  ): Promise<ReminderPublic> {
    const business = await BusinessModel.findOne({ publicId: businessPublicId });
    if (!business) {
      throw new Error(`BUSINESS_NOT_FOUND: Business ${businessPublicId} not found.`);
    }

    // 1. Idempotency Guard
    if (input.idempotencyKey) {
      const existing = await CustomerReminderModel.findOne({
        businessPublicId,
        idempotencyKey: input.idempotencyKey
      });
      if (existing) {
        return existing.toPublic();
      }
    }

    const contact = await ContactModel.findOne({
      publicId: input.contactId,
      businessPublicId
    });
    if (!contact) {
      throw new Error(`CONTACT_NOT_FOUND: Customer ${input.contactId} not found.`);
    }
    if (!contact.phone || contact.phone.trim().length < 8) {
      throw new Error(`INVALID_PHONE: Customer ${contact.displayName} has no valid mobile number.`);
    }

    // 2. CRITICAL: Revalidate live outstanding balance from Khata right now!
    const bal = await KhataService.getContactBalance(businessPublicId, contact.publicId);
    if (bal.receivableDue <= 0) {
      throw new Error(
        `SETTLED_DEBT_NO_DUE: Customer ${contact.displayName} has no outstanding due balance (current due: ৳${Money.formatMinorToDecimal(
          bal.receivableDue
        )}). Reminders cannot be issued on settled debts.`
      );
    }

    // 3. Resolve Template Content
    let templateText: string;
    if (input.customMessage?.trim()) {
      TemplateEngine.validateContent(input.customMessage);
      templateText = input.customMessage.trim();
    } else if (input.templateId) {
      const tmpl = await MessagingService.getTemplateById(businessPublicId, input.templateId);
      templateText = tmpl.content;
    } else {
      await MessagingService.ensureStarterTemplates(businessPublicId);
      const tmpls = await MessagingService.listTemplates(businessPublicId, {
        type: TemplateType.FRIENDLY_PAYMENT_REMINDER
      });
      templateText =
        tmpls[0]?.content ||
        'প্রিয় {customer_name}, {business_name}-এ আপনার বকেয়া ৳{amount_due}। পরিশোধের অনুরোধ করছি।';
    }

    const formattedDue = Money.formatMinorToDecimal(bal.receivableDue);
    const renderedMessage = TemplateEngine.render(templateText, {
      business_name: business.name,
      customer_name: contact.displayName,
      amount_due: formattedDue
    });

    let whatsappShareUrl: string | undefined;
    let initialStatus = ReminderStatus.PREPARED;
    let providerMessageId: string | undefined;
    let failureReason: string | undefined;

    if (input.channel === ReminderChannel.WHATSAPP) {
      whatsappShareUrl = WhatsAppHelper.generateShareUrl(contact.phone, renderedMessage);
      initialStatus = ReminderStatus.PREPARED;
    } else if (input.channel === ReminderChannel.SMS) {
      // 4. Send via SMS Provider Adapter
      const smsAdapter = SmsGatewayManager.getAdapter();
      const sendResult = await smsAdapter.sendMessage({
        businessId: businessPublicId,
        recipientPhone: contact.phone,
        messageText: renderedMessage,
        idempotencyKey: input.idempotencyKey
      });

      if (sendResult.success) {
        initialStatus = ReminderStatus.SENT_TO_PROVIDER;
        providerMessageId = sendResult.providerMessageId;
      } else {
        initialStatus = ReminderStatus.FAILED;
        failureReason = sendResult.errorMessage || sendResult.errorCode || 'SMS delivery failed.';
      }
    }

    // 5. Persist Reminder
    const reminder = await CustomerReminderModel.create({
      businessPublicId,
      contactPublicId: contact.publicId,
      customerName: contact.displayName,
      customerPhone: contact.phone,
      outstandingAmountMinor: bal.receivableDue,
      channel: input.channel,
      templatePublicId: input.templateId || null,
      renderedMessage,
      status: initialStatus,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      sentAt: initialStatus === ReminderStatus.SENT_TO_PROVIDER ? new Date() : null,
      failureReason,
      providerMessageId,
      whatsappShareUrl,
      idempotencyKey: input.idempotencyKey || null,
      createdByUserPublicId: userPublicId
    });

    // 6. Log Immutable Communication Record
    await MessagingService.logCommunication({
      businessPublicId,
      contactPublicId: contact.publicId,
      contactName: contact.displayName,
      recipientPhone: contact.phone,
      channel: input.channel === ReminderChannel.WHATSAPP ? CommunicationChannel.WHATSAPP : CommunicationChannel.SMS,
      messageType: CommunicationMessageType.REMINDER,
      templatePublicId: input.templateId || null,
      renderedMessage,
      relatedReminderPublicId: reminder.publicId,
      providerMessageId,
      status:
        initialStatus === ReminderStatus.SENT_TO_PROVIDER
          ? CommunicationStatus.SENT_TO_PROVIDER
          : initialStatus === ReminderStatus.FAILED
          ? CommunicationStatus.FAILED
          : CommunicationStatus.PREPARED,
      failureReason,
      createdByUserPublicId: userPublicId
    });

    if (initialStatus === ReminderStatus.FAILED && failureReason?.includes('INTEGRATION_REQUIRED')) {
      throw new Error(failureReason);
    }

    return reminder.toPublic();
  }

  /**
   * Executes a group reminder campaign with batch limits and anti-promo safeguards.
   */
  public static async createGroupCampaign(
    businessPublicId: string,
    userPublicId: string,
    input: CreateGroupReminderCampaignRequest
  ): Promise<GroupReminderCampaignPublic> {
    // 1. Idempotency Guard
    if (input.idempotencyKey) {
      const existing = await GroupReminderCampaignModel.findOne({
        businessPublicId,
        idempotencyKey: input.idempotencyKey
      });
      if (existing) {
        return existing.toPublic();
      }
    }

    // 2. Preview & Revalidate
    const preview = await this.previewReminders(businessPublicId, {
      channel: input.channel,
      templateId: input.templateId,
      customMessage: input.customMessage,
      minDueMinor: input.minDueMinor,
      maxDueMinor: input.maxDueMinor,
      selectedContactIds: input.selectedContactIds
    });

    const eligibleRecipients = preview.recipients.filter((r) => r.isEligible);
    if (eligibleRecipients.length === 0) {
      throw new Error('NO_ELIGIBLE_RECIPIENTS: No eligible customers with outstanding dues found.');
    }
    if (eligibleRecipients.length > 100) {
      throw new Error('CAMPAIGN_BATCH_LIMIT_EXCEEDED: Maximum 100 recipients allowed per group campaign.');
    }

    // 3. Create Campaign Record
    const campaign = await GroupReminderCampaignModel.create({
      businessPublicId,
      name: input.name.trim(),
      channel: input.channel,
      status: 'PROCESSING',
      totalRecipients: eligibleRecipients.length,
      totalAmountMinor: preview.totalReceivableMinor,
      queuedCount: eligibleRecipients.length,
      sentCount: 0,
      failedCount: 0,
      idempotencyKey: input.idempotencyKey || null,
      createdByUserPublicId: userPublicId
    });

    let sent = 0;
    let failed = 0;

    // 4. Dispatch Individual Reminders
    for (const r of eligibleRecipients) {
      try {
        await this.createReminder(businessPublicId, userPublicId, {
          contactId: r.contactId,
          channel: input.channel,
          templateId: input.templateId,
          customMessage: input.customMessage,
          idempotencyKey: `${campaign.publicId}:${r.contactId}`
        });
        sent++;
      } catch (err: any) {
        failed++;
      }
    }

    campaign.sentCount = sent;
    campaign.failedCount = failed;
    campaign.status = failed === 0 ? 'COMPLETED' : sent > 0 ? 'PARTIALLY_DELIVERED' : 'FAILED';
    campaign.completedAt = new Date();
    await campaign.save();

    return campaign.toPublic();
  }

  /**
   * Lists customer reminders for a business.
   */
  public static async listReminders(
    businessPublicId: string,
    query: { contactId?: string; channel?: ReminderChannel; status?: ReminderStatus; limit?: number; skip?: number } = {}
  ): Promise<{ reminders: ReminderPublic[]; total: number }> {
    const filter: Record<string, any> = { businessPublicId };
    if (query.contactId) filter.contactPublicId = query.contactId;
    if (query.channel) filter.channel = query.channel;
    if (query.status) filter.status = query.status;

    const limit = Math.min(Math.max(query.limit ?? 50, 1), 100);
    const skip = Math.max(query.skip ?? 0, 0);

    const [docs, total] = await Promise.all([
      CustomerReminderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      CustomerReminderModel.countDocuments(filter)
    ]);

    return {
      reminders: docs.map((d: ICustomerReminderDocument) => d.toPublic()),
      total
    };
  }

  /**
   * Retrieves single reminder by ID.
   */
  public static async getReminderById(
    businessPublicId: string,
    reminderPublicId: string
  ): Promise<ReminderPublic> {
    const reminder = await CustomerReminderModel.findOne({
      publicId: reminderPublicId,
      businessPublicId
    });
    if (!reminder) {
      throw new Error(`REMINDER_NOT_FOUND: Reminder ${reminderPublicId} not found.`);
    }
    return reminder.toPublic();
  }
}
