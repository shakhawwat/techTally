import mongoose, { Schema, Document, Model } from 'mongoose';
import { ContactType, ContactStatus, ContactPublic, MinorUnitAmount } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IContactDocument extends Document {
  publicId: string; // cnt_...
  businessPublicId: string; // biz_...
  contactType: ContactType;
  displayName: string;
  phone?: string | null;
  phoneNormalized?: string | null;
  address?: string | null;
  notes?: string | null;
  creditLimitMinor?: MinorUnitAmount | null;
  status: ContactStatus;
  createdByUserPublicId: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): ContactPublic;
}

const ContactSchema = new Schema<IContactDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('cnt'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    contactType: {
      type: String,
      enum: Object.values(ContactType),
      required: true,
      index: true
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 150,
      index: true
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30
    },
    phoneNormalized: {
      type: String,
      trim: true,
      maxlength: 30,
      index: true
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500
    },
    creditLimitMinor: {
      type: Number,
      default: null,
      min: 0
    },
    status: {
      type: String,
      enum: Object.values(ContactStatus),
      default: ContactStatus.ACTIVE,
      index: true
    },
    createdByUserPublicId: {
      type: String,
      required: true
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    collection: 'contacts'
  }
);

// Indexes
// Scoped primary lookup: businessPublicId + publicId
ContactSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
// Fast filter by status & type
ContactSchema.index({ businessPublicId: 1, contactType: 1, status: 1 });
// Phone search within business (non-unique, multiple contacts may legitimately share a phone)
ContactSchema.index({ businessPublicId: 1, phoneNormalized: 1 });
// Display name text index for autocomplete and fast Bengali/English substring searches
ContactSchema.index({ businessPublicId: 1, displayName: 1 });

ContactSchema.methods.toPublic = function (this: IContactDocument): ContactPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    contactType: this.contactType,
    displayName: this.displayName,
    phone: this.phone || null,
    phoneNormalized: this.phoneNormalized || null,
    address: this.address || null,
    notes: this.notes || null,
    creditLimitMinor: this.creditLimitMinor ?? null,
    status: this.status,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const ContactModel: Model<IContactDocument> =
  mongoose.models.Contact || mongoose.model<IContactDocument>('Contact', ContactSchema);
