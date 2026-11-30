import mongoose, { Schema, Document, Model } from 'mongoose';
import { CashSessionStatus, CashSessionPublic, MinorUnitAmount } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface ICashSessionDocument extends Document {
  publicId: string; // cses_...
  businessPublicId: string; // biz_...
  sessionNumber: number;
  cashAccountPublicId: string; // acc_...
  status: CashSessionStatus;
  openedAt: Date;
  openedByUserPublicId: string; // usr_...
  openingCountedPoisha: MinorUnitAmount;
  openingLedgerPoisha: MinorUnitAmount;
  openingVariancePoisha: MinorUnitAmount;
  openingNotes?: string;
  closedAt?: Date;
  closedByUserPublicId?: string; // usr_...
  closingCountedPoisha?: MinorUnitAmount;
  closingLedgerPoisha?: MinorUnitAmount;
  closingVariancePoisha?: MinorUnitAmount;
  closingNotes?: string;
  reconciliationNotes?: string;
  businessTimezone: string;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): CashSessionPublic;
}

const CashSessionSchema = new Schema<ICashSessionDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('cses'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    sessionNumber: {
      type: Number,
      required: true
    },
    cashAccountPublicId: {
      type: String,
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(CashSessionStatus),
      default: CashSessionStatus.OPEN,
      required: true,
      index: true
    },
    openedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
      index: true
    },
    openedByUserPublicId: {
      type: String,
      required: true,
      index: true
    },
    openingCountedPoisha: {
      type: Number,
      required: true,
      min: 0
    },
    openingLedgerPoisha: {
      type: Number,
      required: true
    },
    openingVariancePoisha: {
      type: Number,
      required: true
    },
    openingNotes: {
      type: String,
      maxlength: 500
    },
    closedAt: {
      type: Date,
      index: true
    },
    closedByUserPublicId: {
      type: String
    },
    closingCountedPoisha: {
      type: Number,
      min: 0
    },
    closingLedgerPoisha: {
      type: Number
    },
    closingVariancePoisha: {
      type: Number
    },
    closingNotes: {
      type: String,
      maxlength: 500
    },
    reconciliationNotes: {
      type: String,
      maxlength: 1000
    },
    businessTimezone: {
      type: String,
      default: 'Asia/Dhaka',
      required: true
    },
    auditMetadata: {
      ipAddress: { type: String },
      userAgent: { type: String }
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    collection: 'cash_sessions'
  }
);

// Indexes
// Scoped publicId lookup
CashSessionSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });

// Sequential session number per business
CashSessionSchema.index({ businessPublicId: 1, sessionNumber: 1 }, { unique: true });

// CRITICAL CONCURRENCY GUARD: At most ONE OPEN cash session per business drawer
CashSessionSchema.index(
  { businessPublicId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: CashSessionStatus.OPEN }
  }
);

// Recency ordering for sessions
CashSessionSchema.index({ businessPublicId: 1, openedAt: -1 });

CashSessionSchema.methods.toPublic = function (this: ICashSessionDocument): CashSessionPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    sessionNumber: this.sessionNumber,
    cashAccountId: this.cashAccountPublicId,
    status: this.status,
    openedAt: this.openedAt.toISOString(),
    openedByUserId: this.openedByUserPublicId,
    openingCountedPoisha: this.openingCountedPoisha,
    openingLedgerPoisha: this.openingLedgerPoisha,
    openingVariancePoisha: this.openingVariancePoisha,
    openingNotes: this.openingNotes,
    closedAt: this.closedAt ? this.closedAt.toISOString() : undefined,
    closedByUserId: this.closedByUserPublicId,
    closingCountedPoisha: this.closingCountedPoisha,
    closingLedgerPoisha: this.closingLedgerPoisha,
    closingVariancePoisha: this.closingVariancePoisha,
    closingNotes: this.closingNotes,
    reconciliationNotes: this.reconciliationNotes,
    businessTimezone: this.businessTimezone,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const CashSessionModel: Model<ICashSessionDocument> =
  mongoose.models.CashSession || mongoose.model<ICashSessionDocument>('CashSession', CashSessionSchema);
