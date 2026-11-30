import mongoose, { Schema, Document, Model } from 'mongoose';
import { generatePublicId } from '../../shared/id';

export interface IAuditLogDocument extends Document {
  publicId: string;
  eventType: string;
  actor: {
    userId?: string;
    userEmail?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  target: {
    entityType?: string;
    entityId?: string;
    businessId?: string;
  };
  details?: Record<string, unknown>;
  status: 'SUCCESS' | 'FAILURE';
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('aud'),
      index: true
    },
    eventType: {
      type: String,
      required: true,
      index: true
    },
    actor: {
      userId: { type: String, index: true },
      userEmail: { type: String },
      ipAddress: { type: String },
      userAgent: { type: String }
    },
    target: {
      entityType: { type: String },
      entityId: { type: String },
      businessId: { type: String, index: true }
    },
    details: {
      type: Schema.Types.Mixed,
      default: {}
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILURE'],
      required: true,
      index: true
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false
  }
);

AuditLogSchema.index({ 'target.businessId': 1, createdAt: -1 });
AuditLogSchema.index({ eventType: 1, createdAt: -1 });

export const AuditLogModel: Model<IAuditLogDocument> =
  mongoose.models.AuditLog || mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);
