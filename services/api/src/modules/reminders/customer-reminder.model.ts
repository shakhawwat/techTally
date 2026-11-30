import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  ReminderChannel,
  ReminderStatus,
  ReminderPublic,
  MinorUnitAmount
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';
import { Money } from '../../shared/money';

export interface ICustomerReminderDocument extends Document {
  publicId: string; // rem_...
  businessPublicId: string; // biz_...
  contactPublicId: string; // cnt_...
  customerName: string;
  customerPhone: string;
  outstandingAmountMinor: MinorUnitAmount;
  channel: ReminderChannel;
  templatePublicId?: string | null;
  renderedMessage: string;
  status: ReminderStatus;
  scheduledAt?: Date | null;
  sentAt?: Date | null;
  deliveredAt?: Date | null;
  failureReason?: string | null;
  providerMessageId?: string | null;
  whatsappShareUrl?: string | null;
  campaignPublicId?: string | null;
  idempotencyKey?: string | null;
  createdByUserPublicId: string;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): ReminderPublic;
}

const CustomerReminderSchema = new Schema<ICustomerReminderDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('rem'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    contactPublicId: {
      type: String,
      required: true,
      index: true
    },
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true
    },
    outstandingAmountMinor: {
      type: Number,
      required: true
    },
    channel: {
      type: String,
      enum: Object.values(ReminderChannel),
      required: true,
      index: true
    },
    templatePublicId: {
      type: String,
      index: true
    },
    renderedMessage: {
      type: String,
      required: true,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: Object.values(ReminderStatus),
      default: ReminderStatus.PREPARED,
      index: true
    },
    scheduledAt: {
      type: Date
    },
    sentAt: {
      type: Date
    },
    deliveredAt: {
      type: Date
    },
    failureReason: {
      type: String,
      maxlength: 500
    },
    providerMessageId: {
      type: String,
      index: true
    },
    whatsappShareUrl: {
      type: String
    },
    campaignPublicId: {
      type: String,
      index: true
    },
    idempotencyKey: {
      type: String,
      index: true
    },
    createdByUserPublicId: {
      type: String,
      required: true,
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

CustomerReminderSchema.index({ businessPublicId: 1, idempotencyKey: 1 }, { sparse: true });
CustomerReminderSchema.index({ businessPublicId: 1, contactPublicId: 1, createdAt: -1 });

CustomerReminderSchema.methods.toPublic = function (): ReminderPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    contactId: this.contactPublicId,
    customerName: this.customerName,
    customerPhone: this.customerPhone,
    outstandingAmountMinor: this.outstandingAmountMinor,
    formattedAmount: `৳${Money.formatMinorToDecimal(this.outstandingAmountMinor)}`,
    channel: this.channel as ReminderChannel,
    templateId: this.templatePublicId || undefined,
    renderedMessage: this.renderedMessage,
    status: this.status as ReminderStatus,
    scheduledAt: this.scheduledAt ? this.scheduledAt.toISOString() : undefined,
    sentAt: this.sentAt ? this.sentAt.toISOString() : undefined,
    deliveredAt: this.deliveredAt ? this.deliveredAt.toISOString() : undefined,
    failureReason: this.failureReason || undefined,
    providerMessageId: this.providerMessageId || undefined,
    whatsappShareUrl: this.whatsappShareUrl || undefined,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString()
  };
};

export const CustomerReminderModel: Model<ICustomerReminderDocument> =
  mongoose.models.CustomerReminder ||
  mongoose.model<ICustomerReminderDocument>('CustomerReminder', CustomerReminderSchema);
