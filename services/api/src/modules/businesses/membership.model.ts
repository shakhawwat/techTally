import mongoose, { Schema, Document, Model } from 'mongoose';
import { BusinessRole, BusinessMembershipPublic, ROLE_PERMISSIONS } from '@techytally/contracts';

export interface IBusinessMembershipDocument extends Document {
  businessId: mongoose.Types.ObjectId;
  businessPublicId: string;
  userId: mongoose.Types.ObjectId;
  userPublicId: string;
  role: BusinessRole;
  status: 'active' | 'suspended';
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): BusinessMembershipPublic;
}

const BusinessMembershipSchema = new Schema<IBusinessMembershipDocument>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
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
    role: {
      type: String,
      enum: Object.values(BusinessRole),
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Enforce single active/defined membership record per user per business
BusinessMembershipSchema.index({ businessPublicId: 1, userPublicId: 1 }, { unique: true });
BusinessMembershipSchema.index({ userPublicId: 1, status: 1 });

BusinessMembershipSchema.methods.toPublic = function (): BusinessMembershipPublic {
  const role = this.role as BusinessRole;
  const permissions = ROLE_PERMISSIONS[role] || [];
  return {
    businessId: this.businessPublicId,
    userId: this.userPublicId,
    role: this.role,
    status: this.status,
    permissions,
    joinedAt: this.joinedAt ? this.joinedAt.toISOString() : new Date().toISOString()
  };
};

export const BusinessMembershipModel: Model<IBusinessMembershipDocument> =
  mongoose.models.BusinessMembership ||
  mongoose.model<IBusinessMembershipDocument>('BusinessMembership', BusinessMembershipSchema);
