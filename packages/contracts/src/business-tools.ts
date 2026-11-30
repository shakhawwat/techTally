/**
 * @techytally/contracts - Business Tools, Customer Engagement & Secure Backup Contracts
 */

import { MinorUnitAmount } from './index';

// ==========================================
// 1. BUSINESS NOTES
// ==========================================

export enum NoteCategory {
  GENERAL = 'GENERAL',
  CUSTOMER = 'CUSTOMER',
  SUPPLIER = 'SUPPLIER',
  PURCHASE = 'PURCHASE',
  SALE = 'SALE',
  IMPORTANT = 'IMPORTANT',
  OTHER = 'OTHER'
}

export enum NoteStatus {
  ACTIVE = 'ACTIVE',
  ARCHIVED = 'ARCHIVED'
}

export interface BusinessNotePublic {
  id: string; // bn_...
  businessId: string; // biz_...
  title: string;
  content: string;
  category: NoteCategory;
  isPinned: boolean;
  status: NoteStatus;
  createdByUserPublicId: string;
  updatedByUserPublicId: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBusinessNoteRequest {
  title: string;
  content: string;
  category?: NoteCategory;
  isPinned?: boolean;
}

export interface UpdateBusinessNoteRequest {
  title?: string;
  content?: string;
  category?: NoteCategory;
  isPinned?: boolean;
  status?: NoteStatus;
}

export interface ImportBusinessNoteItem {
  clientLocalId?: string;
  title: string;
  content: string;
  category?: NoteCategory;
  isPinned?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ImportBusinessNotesRequest {
  notes: ImportBusinessNoteItem[];
}

export interface ImportBusinessNotesResult {
  importedCount: number;
  skippedCount: number;
  notes: BusinessNotePublic[];
}

// ==========================================
// 2. MESSAGE TEMPLATES
// ==========================================

export enum TemplateType {
  FRIENDLY_PAYMENT_REMINDER = 'FRIENDLY_PAYMENT_REMINDER',
  PAYMENT_DUE_REMINDER = 'PAYMENT_DUE_REMINDER',
  OUTSTANDING_BALANCE_NOTICE = 'OUTSTANDING_BALANCE_NOTICE',
  PAYMENT_CONFIRMATION = 'PAYMENT_CONFIRMATION',
  INVOICE_REMINDER = 'INVOICE_REMINDER',
  SUPPLIER_PAYMENT_ACKNOWLEDGMENT = 'SUPPLIER_PAYMENT_ACKNOWLEDGMENT'
}

export enum TemplateLanguage {
  BN = 'bn',
  EN = 'en'
}

export interface MessageTemplatePublic {
  id: string; // tmpl_...
  businessId: string;
  templateType: TemplateType;
  language: TemplateLanguage;
  name: string;
  content: string; // e.g. "প্রিয় {customer_name}, {business_name}-এ আপনার বকেয়া ৳{amount_due}। পরিশোধের জন্য অনুরোধ করা হচ্ছে।"
  placeholders: string[]; // ['business_name', 'customer_name', 'amount_due']
  isSystemDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMessageTemplateRequest {
  templateType: TemplateType;
  language: TemplateLanguage;
  name: string;
  content: string;
}

export interface UpdateMessageTemplateRequest {
  name?: string;
  content?: string;
}

// ==========================================
// 3. REMINDERS & CAMPAIGNS
// ==========================================

export enum ReminderChannel {
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP'
}

export enum ReminderStatus {
  DRAFT = 'DRAFT',
  PREPARED = 'PREPARED',
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  SENT_TO_PROVIDER = 'SENT_TO_PROVIDER',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED'
}

export interface ReminderRecipientPreview {
  contactId: string;
  displayName: string;
  phone: string;
  receivableDueMinor: MinorUnitAmount;
  formattedDue: string;
  renderedMessage: string;
  channel: ReminderChannel;
  isEligible: boolean;
  ineligibilityReason?: string;
  whatsappShareUrl?: string; // Generated for manual WhatsApp sharing
}

export interface ReminderPreviewRequest {
  contactId?: string;
  channel?: ReminderChannel;
  templateId?: string;
  customMessage?: string;
  minDueMinor?: MinorUnitAmount;
  maxDueMinor?: MinorUnitAmount;
  selectedContactIds?: string[];
}

export interface ReminderPreviewResponse {
  businessId: string;
  totalEligibleRecipients: number;
  totalReceivableMinor: MinorUnitAmount;
  formattedTotalReceivable: string;
  recipients: ReminderRecipientPreview[];
  channel: ReminderChannel;
}

export interface CreateReminderRequest {
  contactId: string;
  channel: ReminderChannel;
  templateId?: string;
  customMessage?: string;
  idempotencyKey?: string;
  scheduledAt?: string;
}

export interface ReminderPublic {
  id: string; // rem_...
  businessId: string;
  contactId: string;
  customerName: string;
  customerPhone: string;
  outstandingAmountMinor: MinorUnitAmount;
  formattedAmount: string;
  channel: ReminderChannel;
  templateId?: string;
  renderedMessage: string;
  status: ReminderStatus;
  scheduledAt?: string;
  sentAt?: string;
  deliveredAt?: string;
  failureReason?: string;
  providerMessageId?: string;
  whatsappShareUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGroupReminderCampaignRequest {
  name: string;
  channel: ReminderChannel;
  templateId?: string;
  customMessage?: string;
  minDueMinor?: MinorUnitAmount;
  maxDueMinor?: MinorUnitAmount;
  selectedContactIds?: string[];
  idempotencyKey?: string;
}

export interface GroupReminderCampaignPublic {
  id: string; // cmp_...
  businessId: string;
  name: string;
  channel: ReminderChannel;
  status: 'PENDING' | 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'PARTIALLY_DELIVERED';
  totalRecipients: number;
  totalAmountMinor: MinorUnitAmount;
  queuedCount: number;
  sentCount: number;
  failedCount: number;
  createdByUserPublicId: string;
  createdAt: string;
  completedAt?: string;
}

// ==========================================
// 4. COMMUNICATION HISTORY
// ==========================================

export enum CommunicationChannel {
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP'
}

export enum CommunicationStatus {
  PREPARED = 'PREPARED',
  MANUAL_SHARE_OPENED = 'MANUAL_SHARE_OPENED',
  QUEUED = 'QUEUED',
  SENT_TO_PROVIDER = 'SENT_TO_PROVIDER',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  UNKNOWN = 'UNKNOWN'
}

export enum CommunicationMessageType {
  REMINDER = 'REMINDER',
  CONFIRMATION = 'CONFIRMATION',
  STATEMENT = 'STATEMENT',
  MANUAL = 'MANUAL'
}

export interface CommunicationRecordPublic {
  id: string; // comm_...
  businessId: string;
  contactId: string;
  contactName: string;
  recipientReference: string; // masked phone e.g. 017****1234
  channel: CommunicationChannel;
  messageType: CommunicationMessageType;
  templateId?: string;
  messagePreview: string; // truncated safe snippet
  relatedInvoiceId?: string;
  relatedReminderId?: string;
  providerMessageId?: string;
  status: CommunicationStatus;
  failureReason?: string;
  createdByUserPublicId: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 5. BUSINESS SETTINGS
// ==========================================

export interface ReminderPreferences {
  enabled: boolean;
  minimumDueAmountMinor: MinorUnitAmount;
  defaultChannel: ReminderChannel;
  reminderFrequencyDays: number;
  autoRemindersEnabled: boolean;
  defaultTemplateId?: string;
}

export interface MessagingPreferences {
  smsProvider: 'NONE' | 'CUSTOM';
  senderId?: string;
  includeBusinessPhone: boolean;
  smsConfigured: boolean;
}

export interface BackupPreferences {
  autoBackupEnabled: boolean;
  retentionDays: number;
}

export interface BusinessSettingsPublic {
  businessId: string;
  preferredLanguage: 'bn' | 'en';
  businessTimezone: string;
  preferredCurrency: string;
  reminderPreferences: ReminderPreferences;
  messagingPreferences: MessagingPreferences;
  backupPreferences: BackupPreferences;
  updatedAt: string;
}

export interface UpdateBusinessSettingsRequest {
  preferredLanguage?: 'bn' | 'en';
  businessTimezone?: string;
  reminderPreferences?: Partial<ReminderPreferences>;
  messagingPreferences?: Partial<MessagingPreferences>;
  backupPreferences?: Partial<BackupPreferences>;
}

// ==========================================
// 6. BACKUP & RECOVERY
// ==========================================

export enum BackupStatus {
  NOT_CONFIGURED = 'NOT_CONFIGURED',
  BACKUP_RUNNING = 'BACKUP_RUNNING',
  BACKUP_COMPLETED = 'BACKUP_COMPLETED',
  BACKUP_FAILED = 'BACKUP_FAILED',
  RESTORE_VERIFIED = 'RESTORE_VERIFIED',
  RESTORE_VERIFICATION_FAILED = 'RESTORE_VERIFICATION_FAILED'
}

export interface RestoreVerificationPublic {
  verifiedAt: string;
  targetIsolatedDb: string;
  collectionsRestored: number;
  documentsRestored: number;
  financialReconciliationPassed: boolean;
  isVerified: boolean;
  details?: string;
}

export interface BackupRecordPublic {
  id: string; // bkp_...
  businessId?: string; // Optional if global system backup
  databaseName: string;
  status: BackupStatus;
  artifactSize: number;
  checksumSha256: string;
  encryptionAlgorithm: 'AES-256-GCM';
  createdAt: string;
  completedAt?: string;
  restoreVerification?: RestoreVerificationPublic;
  failureReason?: string;
}

export interface BackupStatusResponse {
  currentStatus: BackupStatus;
  lastBackupAt?: string;
  lastRestoreVerificationAt?: string;
  totalBackupsCount: number;
  latestBackup?: BackupRecordPublic;
  toolsAvailable: {
    mongodump: boolean;
    mongorestore: boolean;
  };
}
