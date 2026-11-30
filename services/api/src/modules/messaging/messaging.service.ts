import {
  TemplateType,
  TemplateLanguage,
  MessageTemplatePublic,
  CreateMessageTemplateRequest,
  UpdateMessageTemplateRequest,
  CommunicationChannel,
  CommunicationStatus,
  CommunicationMessageType,
  CommunicationRecordPublic
} from '@techytally/contracts';
import { MessageTemplateModel, IMessageTemplateDocument } from './message-template.model';
import { CommunicationRecordModel, ICommunicationRecordDocument } from './communication-record.model';
import { TemplateEngine } from './template.engine';
import { WhatsAppHelper } from './whatsapp.helper';

export interface StarterTemplateDef {
  templateType: TemplateType;
  language: TemplateLanguage;
  name: string;
  content: string;
}

export const STARTER_TEMPLATES: StarterTemplateDef[] = [
  {
    templateType: TemplateType.FRIENDLY_PAYMENT_REMINDER,
    language: TemplateLanguage.BN,
    name: 'বন্ধুত্বপূর্ণ বাকি তাগাদা (বাংলা)',
    content: 'প্রিয় {customer_name}, {business_name}-এ আপনার বর্তমান বকেয়া ৳{amount_due}। সুবিধাজনক সময়ে পরিশোধের জন্য অনুরোধ করছি।'
  },
  {
    templateType: TemplateType.FRIENDLY_PAYMENT_REMINDER,
    language: TemplateLanguage.EN,
    name: 'Friendly Payment Reminder (English)',
    content: 'Dear {customer_name}, your current due at {business_name} is BDT {amount_due}. Please settle when convenient. Thank you!'
  },
  {
    templateType: TemplateType.PAYMENT_DUE_REMINDER,
    language: TemplateLanguage.BN,
    name: 'বকেয়া পরিশোধের নোটিশ (বাংলা)',
    content: 'জনাব {customer_name}, {business_name}-এ আপনার মোট বাকি ৳{amount_due}। অনুগ্রহ করে দ্রুত পরিশোধ করুন।'
  },
  {
    templateType: TemplateType.PAYMENT_DUE_REMINDER,
    language: TemplateLanguage.EN,
    name: 'Payment Due Notice (English)',
    content: 'Notice from {business_name}: Dear {customer_name}, your balance of BDT {amount_due} is due. Please settle as soon as possible.'
  },
  {
    templateType: TemplateType.OUTSTANDING_BALANCE_NOTICE,
    language: TemplateLanguage.BN,
    name: 'ডিজিটাল খাতা ব্যালেন্স বিবরণী (বাংলা)',
    content: '{business_name}: প্রিয় {customer_name}, আপনার ডিজিটাল খাতার বর্তমান হিসাব: বকেয়া ৳{amount_due}।'
  },
  {
    templateType: TemplateType.OUTSTANDING_BALANCE_NOTICE,
    language: TemplateLanguage.EN,
    name: 'Digital Khata Statement (English)',
    content: '{business_name}: Dear {customer_name}, your Digital Khata outstanding balance is BDT {amount_due}.'
  },
  {
    templateType: TemplateType.PAYMENT_CONFIRMATION,
    language: TemplateLanguage.BN,
    name: 'পেমেন্ট প্রাপ্তি স্বীকার (বাংলা)',
    content: 'ধন্যবাদ {customer_name}! {business_name}-এ আপনার জমা বাবদ ৳{amount_due} গ্রহণ করা হয়েছে।'
  },
  {
    templateType: TemplateType.PAYMENT_CONFIRMATION,
    language: TemplateLanguage.EN,
    name: 'Payment Confirmation (English)',
    content: 'Thank you {customer_name}! Payment of BDT {amount_due} has been received by {business_name}.'
  },
  {
    templateType: TemplateType.INVOICE_REMINDER,
    language: TemplateLanguage.BN,
    name: 'ইনভয়েস বাকি তাগাদা (বাংলা)',
    content: 'ইনভয়েস #{invoice_number}: {business_name}-এ আপনার বকেয়া ৳{amount_due}।'
  },
  {
    templateType: TemplateType.SUPPLIER_PAYMENT_ACKNOWLEDGMENT,
    language: TemplateLanguage.BN,
    name: 'মহাজন পরিশোধ রসিদ (বাংলা)',
    content: 'জনাব {customer_name}, {business_name} হতে আপনার পাওনা বাবদ ৳{amount_due} পরিশোধ করা হয়েছে।'
  }
];

export class MessagingService {
  /**
   * Provisions starter templates for a business idempotently.
   */
  public static async ensureStarterTemplates(businessPublicId: string): Promise<void> {
    const existingCount = await MessageTemplateModel.countDocuments({ businessPublicId });
    if (existingCount > 0) return;

    const docs = STARTER_TEMPLATES.map((tmpl) => ({
      businessPublicId,
      templateType: tmpl.templateType,
      language: tmpl.language,
      name: tmpl.name,
      content: tmpl.content,
      placeholders: TemplateEngine.extractPlaceholders(tmpl.content),
      isSystemDefault: true
    }));

    await MessageTemplateModel.insertMany(docs);
  }

  /**
   * Lists all message templates for a business.
   */
  public static async listTemplates(
    businessPublicId: string,
    filter: { type?: TemplateType; language?: TemplateLanguage } = {}
  ): Promise<MessageTemplatePublic[]> {
    await this.ensureStarterTemplates(businessPublicId);

    const query: Record<string, any> = { businessPublicId };
    if (filter.type) query.templateType = filter.type;
    if (filter.language) query.language = filter.language;

    const templates = await MessageTemplateModel.find(query).sort({ templateType: 1, language: 1 });
    return templates.map((t: IMessageTemplateDocument) => t.toPublic());
  }

  /**
   * Retrieves single template.
   */
  public static async getTemplateById(
    businessPublicId: string,
    templatePublicId: string
  ): Promise<MessageTemplatePublic> {
    const template = await MessageTemplateModel.findOne({
      publicId: templatePublicId,
      businessPublicId
    });

    if (!template) {
      throw new Error(`TEMPLATE_NOT_FOUND: Template ${templatePublicId} not found.`);
    }

    return template.toPublic();
  }

  /**
   * Creates a new custom message template.
   */
  public static async createTemplate(
    businessPublicId: string,
    input: CreateMessageTemplateRequest
  ): Promise<MessageTemplatePublic> {
    const name = input.name?.trim();
    const content = input.content?.trim();

    if (!name || name.length < 1 || name.length > 150) {
      throw new Error('INVALID_TEMPLATE_NAME: Name must be between 1 and 150 characters.');
    }
    if (!content || content.length < 1 || content.length > 1000) {
      throw new Error('INVALID_TEMPLATE_CONTENT: Content must be between 1 and 1000 characters.');
    }

    // Validate placeholders
    const placeholders = TemplateEngine.validateContent(content);

    const template = await MessageTemplateModel.create({
      businessPublicId,
      templateType: input.templateType,
      language: input.language || TemplateLanguage.BN,
      name,
      content,
      placeholders,
      isSystemDefault: false
    });

    return template.toPublic();
  }

  /**
   * Updates an existing custom template.
   */
  public static async updateTemplate(
    businessPublicId: string,
    templatePublicId: string,
    input: UpdateMessageTemplateRequest
  ): Promise<MessageTemplatePublic> {
    const template = await MessageTemplateModel.findOne({
      publicId: templatePublicId,
      businessPublicId
    });

    if (!template) {
      throw new Error(`TEMPLATE_NOT_FOUND: Template ${templatePublicId} not found.`);
    }

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name || name.length < 1 || name.length > 150) {
        throw new Error('INVALID_TEMPLATE_NAME: Name must be between 1 and 150 characters.');
      }
      template.name = name;
    }

    if (input.content !== undefined) {
      const content = input.content.trim();
      if (!content || content.length < 1 || content.length > 1000) {
        throw new Error('INVALID_TEMPLATE_CONTENT: Content must be between 1 and 1000 characters.');
      }
      const placeholders = TemplateEngine.validateContent(content);
      template.content = content;
      template.placeholders = placeholders;
    }

    await template.save();
    return template.toPublic();
  }

  /**
   * Logs an immutable communication record.
   */
  public static async logCommunication(params: {
    businessPublicId: string;
    contactPublicId: string;
    contactName: string;
    recipientPhone: string;
    channel: CommunicationChannel;
    messageType: CommunicationMessageType;
    templatePublicId?: string | null;
    renderedMessage: string;
    relatedInvoicePublicId?: string | null;
    relatedReminderPublicId?: string | null;
    providerMessageId?: string | null;
    status: CommunicationStatus;
    failureReason?: string | null;
    createdByUserPublicId: string;
  }): Promise<CommunicationRecordPublic> {
    const maskedPhone = WhatsAppHelper.maskPhoneNumber(params.recipientPhone);
    const messagePreview = params.renderedMessage.slice(0, 140);

    const record = await CommunicationRecordModel.create({
      businessPublicId: params.businessPublicId,
      contactPublicId: params.contactPublicId,
      contactName: params.contactName,
      recipientReference: maskedPhone,
      channel: params.channel,
      messageType: params.messageType,
      templatePublicId: params.templatePublicId || null,
      messagePreview,
      renderedMessage: params.renderedMessage,
      relatedInvoicePublicId: params.relatedInvoicePublicId || null,
      relatedReminderPublicId: params.relatedReminderPublicId || null,
      providerMessageId: params.providerMessageId || null,
      status: params.status,
      failureReason: params.failureReason || null,
      createdByUserPublicId: params.createdByUserPublicId
    });

    return record.toPublic();
  }

  /**
   * Lists communication history records for a business or contact.
   */
  public static async listCommunications(
    businessPublicId: string,
    query: {
      contactPublicId?: string;
      channel?: CommunicationChannel;
      status?: CommunicationStatus;
      limit?: number;
      skip?: number;
    } = {}
  ): Promise<{ communications: CommunicationRecordPublic[]; total: number }> {
    const filter: Record<string, any> = { businessPublicId };

    if (query.contactPublicId) {
      filter.contactPublicId = query.contactPublicId;
    }
    if (query.channel) {
      filter.channel = query.channel;
    }
    if (query.status) {
      filter.status = query.status;
    }

    const limit = Math.min(Math.max(query.limit ?? 50, 1), 100);
    const skip = Math.max(query.skip ?? 0, 0);

    const [docs, total] = await Promise.all([
      CommunicationRecordModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      CommunicationRecordModel.countDocuments(filter)
    ]);

    return {
      communications: docs.map((d: ICommunicationRecordDocument) => d.toPublic()),
      total
    };
  }

  /**
   * Retrieves single communication record.
   */
  public static async getCommunicationById(
    businessPublicId: string,
    commPublicId: string
  ): Promise<CommunicationRecordPublic> {
    const record = await CommunicationRecordModel.findOne({
      publicId: commPublicId,
      businessPublicId
    });

    if (!record) {
      throw new Error(`COMMUNICATION_NOT_FOUND: Record ${commPublicId} not found.`);
    }

    return record.toPublic();
  }

  /**
   * Generates a WhatsApp share URL and records communication in PREPARED state.
   */
  public static async generateWhatsAppShareLink(
    businessPublicId: string,
    contactPublicId: string,
    contactName: string,
    recipientPhone: string,
    renderedMessage: string,
    userPublicId: string
  ): Promise<{ shareUrl: string; communicationId: string }> {
    const shareUrl = WhatsAppHelper.generateShareUrl(recipientPhone, renderedMessage);
    const comm = await this.logCommunication({
      businessPublicId,
      contactPublicId,
      contactName: contactName || 'Customer',
      recipientPhone,
      channel: CommunicationChannel.WHATSAPP,
      status: CommunicationStatus.PREPARED,
      messageType: CommunicationMessageType.REMINDER,
      renderedMessage,
      createdByUserPublicId: userPublicId
    });
    return { shareUrl, communicationId: comm.id };
  }
}
