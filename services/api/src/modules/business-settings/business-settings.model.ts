import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  BusinessSettingsPublic,
  ReminderChannel
} from '@techytally/contracts';

export interface IBusinessSettingsDocument extends Document {
  businessPublicId: string; // biz_...
  preferredLanguage: 'bn' | 'en';
  businessTimezone: string;
  preferredCurrency: string;
  reminderPreferences: {
    enabled: boolean;
    minimumDueAmountMinor: number;
    defaultChannel: ReminderChannel;
    reminderFrequencyDays: number;
    autoRemindersEnabled: boolean;
    defaultTemplateId?: string | null;
  };
  messagingPreferences: {
    smsProvider: 'NONE' | 'CUSTOM';
    senderId?: string | null;
    includeBusinessPhone: boolean;
    smsConfigured: boolean;
  };
  backupPreferences: {
    autoBackupEnabled: boolean;
    retentionDays: number;
  };
  createdAt: Date;
  updatedAt: Date;
  toPublic(): BusinessSettingsPublic;
}

const BusinessSettingsSchema = new Schema<IBusinessSettingsDocument>(
  {
    businessPublicId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    preferredLanguage: {
      type: String,
      enum: ['bn', 'en'],
      default: 'bn'
    },
    businessTimezone: {
      type: String,
      default: 'Asia/Dhaka'
    },
    preferredCurrency: {
      type: String,
      default: 'BDT'
    },
    reminderPreferences: {
      enabled: { type: Boolean, default: false },
      minimumDueAmountMinor: { type: Number, default: 5000 },
      defaultChannel: { type: String, enum: Object.values(ReminderChannel), default: ReminderChannel.SMS },
      reminderFrequencyDays: { type: Number, default: 7 },
      autoRemindersEnabled: { type: Boolean, default: false },
      defaultTemplateId: { type: String, default: null }
    },
    messagingPreferences: {
      smsProvider: { type: String, enum: ['NONE', 'CUSTOM'], default: 'NONE' },
      senderId: { type: String, default: null },
      includeBusinessPhone: { type: Boolean, default: true },
      smsConfigured: { type: Boolean, default: false }
    },
    backupPreferences: {
      autoBackupEnabled: { type: Boolean, default: false },
      retentionDays: { type: Number, default: 30 }
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

BusinessSettingsSchema.methods.toPublic = function (): BusinessSettingsPublic {
  return {
    businessId: this.businessPublicId,
    preferredLanguage: this.preferredLanguage,
    businessTimezone: this.businessTimezone,
    preferredCurrency: this.preferredCurrency,
    reminderPreferences: {
      enabled: this.reminderPreferences.enabled,
      minimumDueAmountMinor: this.reminderPreferences.minimumDueAmountMinor,
      defaultChannel: this.reminderPreferences.defaultChannel as ReminderChannel,
      reminderFrequencyDays: this.reminderPreferences.reminderFrequencyDays,
      autoRemindersEnabled: this.reminderPreferences.autoRemindersEnabled,
      defaultTemplateId: this.reminderPreferences.defaultTemplateId || undefined
    },
    messagingPreferences: {
      smsProvider: this.messagingPreferences.smsProvider,
      senderId: this.messagingPreferences.senderId || undefined,
      includeBusinessPhone: this.messagingPreferences.includeBusinessPhone,
      smsConfigured: this.messagingPreferences.smsConfigured
    },
    backupPreferences: {
      autoBackupEnabled: this.backupPreferences.autoBackupEnabled,
      retentionDays: this.backupPreferences.retentionDays
    },
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString()
  };
};

export const BusinessSettingsModel: Model<IBusinessSettingsDocument> =
  mongoose.models.BusinessSettings ||
  mongoose.model<IBusinessSettingsDocument>('BusinessSettings', BusinessSettingsSchema);
