import mongoose, { Schema, Document, Model } from 'mongoose';
import { generatePublicId } from '../../shared/id';

export interface ISessionDocument extends Document {
  publicId: string;
  userId: mongoose.Types.ObjectId;
  userPublicId: string;
  refreshTokenHash: string;
  familyId: string;
  isRevoked: boolean;
  revokedAt?: Date | null;
  revocationReason?: string | null;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISessionDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('ses'),
      index: true
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    userPublicId: {
      type: String,
      required: true,
      index: true
    },
    refreshTokenHash: {
      type: String,
      required: true,
      index: true
    },
    familyId: {
      type: String,
      required: true,
      index: true
    },
    isRevoked: {
      type: Boolean,
      default: false,
      index: true
    },
    revokedAt: {
      type: Date,
      default: null
    },
    revocationReason: {
      type: String,
      default: null
    },
    ipAddress: {
      type: String
    },
    userAgent: {
      type: String
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 } // MongoDB TTL index: removes document after expiresAt
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Compound index for active user sessions lookup
SessionSchema.index({ userPublicId: 1, isRevoked: 1 });
SessionSchema.index({ familyId: 1, isRevoked: 1 });

export const SessionModel: Model<ISessionDocument> =
  mongoose.models.Session || mongoose.model<ISessionDocument>('Session', SessionSchema);
