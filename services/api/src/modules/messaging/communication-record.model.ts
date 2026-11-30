import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  CommunicationChannel,
  CommunicationStatus,
  CommunicationMessageType,
  CommunicationRecordPublic
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface ICommunicationRecordDocument extends Document {
  publicId: string; // comm_...
  businessPublicId: string; // biz_...
  contactPublicId: string; // cnt_...
  contactName: string;
  recipientReference: string; // masked phone e.g. 017****1234
  recipientPhoneEncrypted?: string;
  channel: CommunicationChannel;
  messageType: CommunicationMessageType;
  templatePublicId?: string | null;
  messagePreview: string;
  renderedMessage?: string;
  relatedInvoicePublicId?: string | null;
  relatedReminderPublicId?: string | null;
  providerMessageId?: string | null;
  status: CommunicationStatus;
  failureReason?: string | null;
  createdByUserPublicId: string;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): CommunicationRecordPublic;
}

const CommunicationRecordSchema = new Schema<ICommunicationRecordDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('comm'),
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
    contactName: {
      type: String,
      required: true,
      trim: true
    },
    recipientReference: {
      type: String,
      required: true,
      trim: true
    },
    recipientPhoneEncrypted: {
      type: String
    },
    channel: {
      type: String,
      enum: Object.values(CommunicationChannel),
      required: true,
      index: true
    },
    messageType: {
      type: String,
      enum: Object.values(CommunicationMessageType),
      default: CommunicationMessageType.REMINDER,
      index: true
    },
    templatePublicId: {
      type: String,
      index: true
    },
    messagePreview: {
      type: String,
      required: true,
      maxlength: 150
    },
    renderedMessage: {
      type: String,
      maxlength: 1000
    },
    relatedInvoicePublicId: {
      type: String,
      index: true
    },
    relatedReminderPublicId: {
      type: String,
      index: true
    },
    providerMessageId: {
      type: String,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(CommunicationStatus),
      default: CommunicationStatus.PREPARED,
      index: true
    },
    failureReason: {
      type: String,
      maxlength: 500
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

CommunicationRecordSchema.index({ businessPublicId: 1, contactPublicId: 1, createdAt: -1 });
CommunicationRecordSchema.index({ businessPublicId: 1, status: 1, createdAt: -1 });

CommunicationRecordSchema.methods.toPublic = function (): CommunicationRecordPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    contactId: this.contactPublicId,
    contactName: this.contactName,
    recipientReference: this.recipientReference,
    channel: this.channel as CommunicationChannel,
    messageType: this.messageType as CommunicationMessageType,
    templateId: this.templatePublicId || undefined,
    messagePreview: this.messagePreview,
    relatedInvoiceId: this.relatedInvoicePublicId || undefined,
    relatedReminderId: this.relatedReminderPublicId || undefined,
    providerMessageId: this.providerMessageId || undefined,
    status: this.status as CommunicationStatus,
    failureReason: this.failureReason || undefined,
    createdByUserPublicId: this.createdByUserPublicId,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString()
  };
};

export const CommunicationRecordModel: Model<ICommunicationRecordDocument> =
  mongoose.models.CommunicationRecord ||
  mongoose.model<ICommunicationRecordDocument>('CommunicationRecord', CommunicationRecordSchema);
