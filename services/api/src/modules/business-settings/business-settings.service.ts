import {
  BusinessSettingsPublic,
  UpdateBusinessSettingsRequest,
  ReminderChannel
} from '@techytally/contracts';
import { BusinessSettingsModel } from './business-settings.model';
import { AuditService } from '../audit/audit.service';

export class BusinessSettingsService {
  /**
   * Retrieves or initializes default business settings.
   */
  public static async getSettings(businessPublicId: string): Promise<BusinessSettingsPublic> {
    let settings = await BusinessSettingsModel.findOne({ businessPublicId });
    if (!settings) {
      settings = await BusinessSettingsModel.create({
        businessPublicId,
        preferredLanguage: 'bn',
        businessTimezone: 'Asia/Dhaka',
        preferredCurrency: 'BDT',
        reminderPreferences: {
          enabled: false,
          minimumDueAmountMinor: 5000,
          defaultChannel: ReminderChannel.SMS,
          reminderFrequencyDays: 7,
          autoRemindersEnabled: false,
          defaultTemplateId: null
        },
        messagingPreferences: {
          smsProvider: 'NONE',
          senderId: null,
          includeBusinessPhone: true,
          smsConfigured: false
        },
        backupPreferences: {
          autoBackupEnabled: false,
          retentionDays: 30
        }
      });
    }
    return settings.toPublic();
  }

  /**
   * Updates business settings and records an audit event.
   */
  public static async updateSettings(
    businessPublicId: string,
    userPublicId: string,
    input: UpdateBusinessSettingsRequest,
    context?: { ipAddress?: string; userAgent?: string }
  ): Promise<BusinessSettingsPublic> {
    let settings = await BusinessSettingsModel.findOne({ businessPublicId });
    if (!settings) {
      settings = new BusinessSettingsModel({ businessPublicId });
    }

    if (input.preferredLanguage) {
      if (!['bn', 'en'].includes(input.preferredLanguage)) {
        throw new Error('INVALID_LANGUAGE: Must be either bn or en.');
      }
      settings.preferredLanguage = input.preferredLanguage;
    }

    if (input.businessTimezone) {
      settings.businessTimezone = input.businessTimezone.trim();
    }

    if (input.reminderPreferences) {
      const rp = input.reminderPreferences;
      if (rp.enabled !== undefined) settings.reminderPreferences.enabled = Boolean(rp.enabled);
      if (rp.minimumDueAmountMinor !== undefined) {
        if (rp.minimumDueAmountMinor < 0) {
          throw new Error('INVALID_MIN_DUE: Minimum due amount cannot be negative.');
        }
        settings.reminderPreferences.minimumDueAmountMinor = Math.round(rp.minimumDueAmountMinor);
      }
      if (rp.defaultChannel) settings.reminderPreferences.defaultChannel = rp.defaultChannel;
      if (rp.reminderFrequencyDays !== undefined) {
        if (rp.reminderFrequencyDays < 1) {
          throw new Error('INVALID_FREQUENCY: Frequency must be at least 1 day.');
        }
        settings.reminderPreferences.reminderFrequencyDays = Math.round(rp.reminderFrequencyDays);
      }
      if (rp.autoRemindersEnabled !== undefined) {
        settings.reminderPreferences.autoRemindersEnabled = Boolean(rp.autoRemindersEnabled);
      }
      if (rp.defaultTemplateId !== undefined) {
        settings.reminderPreferences.defaultTemplateId = rp.defaultTemplateId;
      }
    }

    if (input.messagingPreferences) {
      const mp = input.messagingPreferences;
      if (mp.smsProvider) settings.messagingPreferences.smsProvider = mp.smsProvider;
      if (mp.senderId !== undefined) settings.messagingPreferences.senderId = mp.senderId;
      if (mp.includeBusinessPhone !== undefined) {
        settings.messagingPreferences.includeBusinessPhone = Boolean(mp.includeBusinessPhone);
      }
      if (mp.smsConfigured !== undefined) {
        settings.messagingPreferences.smsConfigured = Boolean(mp.smsConfigured);
      }
    }

    if (input.backupPreferences) {
      const bp = input.backupPreferences;
      if (bp.autoBackupEnabled !== undefined) {
        settings.backupPreferences.autoBackupEnabled = Boolean(bp.autoBackupEnabled);
      }
      if (bp.retentionDays !== undefined) {
        if (bp.retentionDays < 1) {
          throw new Error('INVALID_RETENTION: Retention must be at least 1 day.');
        }
        settings.backupPreferences.retentionDays = Math.round(bp.retentionDays);
      }
    }

    await settings.save();

    await AuditService.record({
      eventType: 'BUSINESS_SETTINGS_UPDATED',
      actor: {
        userId: userPublicId,
        ipAddress: context?.ipAddress,
        userAgent: context?.userAgent
      },
      target: {
        entityType: 'BUSINESS_SETTINGS',
        entityId: businessPublicId,
        businessId: businessPublicId
      },
      details: {
        updatedFields: Object.keys(input)
      },
      status: 'SUCCESS'
    });

    return settings.toPublic();
  }
}
