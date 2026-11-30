import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  AccountType,
  NormalBalanceSide,
  CurrencyCode,
  AccountPublic
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IAccountDocument extends Document {
  publicId: string;
  businessPublicId: string;
  accountCode: string;
  name: string;
  accountType: AccountType;
  normalBalance: NormalBalanceSide;
  parentAccountPublicId?: string | null;
  currency: CurrencyCode;
  isActive: boolean;
  isSystemControlled: boolean;
  description?: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): AccountPublic;
}

const AccountSchema = new Schema<IAccountDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('acc'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    accountCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 30
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120
    },
    accountType: {
      type: String,
      enum: Object.values(AccountType),
      required: true,
      index: true
    },
    normalBalance: {
      type: String,
      enum: Object.values(NormalBalanceSide),
      required: true
    },
    parentAccountPublicId: {
      type: String,
      default: null
    },
    currency: {
      type: String,
      enum: Object.values(CurrencyCode),
      default: CurrencyCode.BDT
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    isSystemControlled: {
      type: Boolean,
      default: false
    },
    description: {
      type: String,
      maxlength: 300
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    collection: 'accounts'
  }
);

// Indexes
// Compound unique index ensuring account codes are unique within a single business tenant
AccountSchema.index({ businessPublicId: 1, accountCode: 1 }, { unique: true });
// Compound unique index ensuring publicId lookup is scoped to business
AccountSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
// Index for filtering active accounts by type
AccountSchema.index({ businessPublicId: 1, accountType: 1, isActive: 1 });

AccountSchema.methods.toPublic = function (this: IAccountDocument): AccountPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    accountCode: this.accountCode,
    name: this.name,
    accountType: this.accountType,
    normalBalance: this.normalBalance,
    parentAccountId: this.parentAccountPublicId,
    currency: this.currency,
    isActive: this.isActive,
    isSystemControlled: this.isSystemControlled,
    description: this.description,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const AccountModel: Model<IAccountDocument> =
  mongoose.models.Account || mongoose.model<IAccountDocument>('Account', AccountSchema);
