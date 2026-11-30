import mongoose, { Schema, Document, Model } from 'mongoose';
import { BusinessPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IBusinessDocument extends Document {
  publicId: string;
  name: string;
  businessType: string;
  category?: string;
  ownerUserId: mongoose.Types.ObjectId;
  ownerUserPublicId: string;
  phone?: string;
  address?: string;
  currency: string;
  timezone: string;
  preferredLanguage: 'bn' | 'en';
  status: 'active' | 'suspended';
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): BusinessPublic;
}

const BusinessSchema = new Schema<IBusinessDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('biz'),
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150
    },
    businessType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    category: {
      type: String,
      trim: true,
      maxlength: 100
    },
    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    ownerUserPublicId: {
      type: String,
      required: true,
      index: true
    },
    phone: {
      type: String,
      trim: true
    },
    address: {
      type: String,
      trim: true,
      maxlength: 255
    },
    currency: {
      type: String,
      default: 'BDT',
      uppercase: true,
      maxlength: 10
    },
    timezone: {
      type: String,
      default: 'Asia/Dhaka',
      maxlength: 50
    },
    preferredLanguage: {
      type: String,
      enum: ['bn', 'en'],
      default: 'bn'
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true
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

BusinessSchema.methods.toPublic = function (): BusinessPublic {
  return {
    id: this.publicId,
    name: this.name,
    businessType: this.businessType,
    category: this.category,
    ownerUserId: this.ownerUserPublicId,
    phone: this.phone,
    address: this.address,
    currency: this.currency,
    timezone: this.timezone,
    preferredLanguage: this.preferredLanguage,
    status: this.status,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString()
  };
};

export const BusinessModel: Model<IBusinessDocument> =
  mongoose.models.Business || mongoose.model<IBusinessDocument>('Business', BusinessSchema);
