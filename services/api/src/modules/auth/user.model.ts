import mongoose, { Schema, Document, Model } from 'mongoose';
import { UserPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IUserDocument extends Document {
  publicId: string;
  fullName: string;
  email: string;
  emailNormalized: string;
  passwordHash: string;
  phone?: string;
  preferredLanguage: 'bn' | 'en';
  status: 'active' | 'suspended' | 'pending';
  emailVerifiedAt?: Date | null;
  lastLoginAt?: Date | null;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): UserPublic;
}

const UserSchema = new Schema<IUserDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('usr'),
      index: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255
    },
    emailNormalized: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false // Never returned in normal queries
    },
    phone: {
      type: String,
      trim: true,
      sparse: true
    },
    preferredLanguage: {
      type: String,
      enum: ['bn', 'en'],
      default: 'bn'
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'pending'],
      default: 'active',
      index: true
    },
    emailVerifiedAt: {
      type: Date,
      default: null
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Method to return safe public user object (omits internal ObjectId, passwordHash, etc.)
UserSchema.methods.toPublic = function (): UserPublic {
  return {
    id: this.publicId,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    preferredLanguage: this.preferredLanguage,
    status: this.status,
    emailVerified: Boolean(this.emailVerifiedAt),
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString(),
    lastLoginAt: this.lastLoginAt ? this.lastLoginAt.toISOString() : undefined
  };
};

export const UserModel: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>('User', UserSchema);
