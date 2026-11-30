import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  ReminderChannel,
  GroupReminderCampaignPublic,
  MinorUnitAmount
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IGroupReminderCampaignDocument extends Document {
  publicId: string; // cmp_...
  businessPublicId: string; // biz_...
  name: string;
  channel: ReminderChannel;
  status: 'PENDING' | 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'PARTIALLY_DELIVERED';
  totalRecipients: number;
  totalAmountMinor: MinorUnitAmount;
  queuedCount: number;
  sentCount: number;
  failedCount: number;
  idempotencyKey?: string | null;
  createdByUserPublicId: string;
  createdAt: Date;
  completedAt?: Date | null;
  toPublic(): GroupReminderCampaignPublic;
}

const GroupReminderCampaignSchema = new Schema<IGroupReminderCampaignDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('cmp'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    channel: {
      type: String,
      enum: Object.values(ReminderChannel),
      required: true
    },
    status: {
      type: String,
      enum: ['PENDING', 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'PARTIALLY_DELIVERED'],
      default: 'PENDING',
      index: true
    },
    totalRecipients: {
      type: Number,
      required: true,
      default: 0
    },
    totalAmountMinor: {
      type: Number,
      required: true,
      default: 0
    },
    queuedCount: {
      type: Number,
      default: 0
    },
    sentCount: {
      type: Number,
      default: 0
    },
    failedCount: {
      type: Number,
      default: 0
    },
    idempotencyKey: {
      type: String,
      index: true
    },
    createdByUserPublicId: {
      type: String,
      required: true,
      index: true
    },
    completedAt: {
      type: Date
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

GroupReminderCampaignSchema.index({ businessPublicId: 1, idempotencyKey: 1 }, { sparse: true });

GroupReminderCampaignSchema.methods.toPublic = function (): GroupReminderCampaignPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    name: this.name,
    channel: this.channel as ReminderChannel,
    status: this.status,
    totalRecipients: this.totalRecipients,
    totalAmountMinor: this.totalAmountMinor,
    queuedCount: this.queuedCount,
    sentCount: this.sentCount,
    failedCount: this.failedCount,
    createdByUserPublicId: this.createdByUserPublicId,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    completedAt: this.completedAt ? this.completedAt.toISOString() : undefined
  };
};

export const GroupReminderCampaignModel: Model<IGroupReminderCampaignDocument> =
  mongoose.models.GroupReminderCampaign ||
  mongoose.model<IGroupReminderCampaignDocument>('GroupReminderCampaign', GroupReminderCampaignSchema);
