import mongoose, { Schema, Document, Model } from 'mongoose';
import { POSSessionStatus, POSSessionPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IPOSSessionDocument extends Document {
  publicId: string;
  businessPublicId: string;
  terminalPublicId: string;
  terminalName?: string | null;
  cashierPublicId: string;
  cashierName?: string | null;
  status: POSSessionStatus;
  openedAt: Date;
  closedAt?: Date | null;
  openingNote?: string | null;
  closingNote?: string | null;
  salesCount: number;
  cashSalesMinor: number;
  creditSalesMinor: number;
  partialSalesMinor: number;
  totalCollectedMinor: number;
  totalSalesMinor: number;
  cashboxSessionPublicId?: string | null;
  auditMetadata?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): POSSessionPublic;
}

const POSSessionSchema = new Schema<IPOSSessionDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('pses'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    terminalPublicId: {
      type: String,
      required: true,
      index: true
    },
    terminalName: {
      type: String,
      default: null
    },
    cashierPublicId: {
      type: String,
      required: true,
      index: true
    },
    cashierName: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: Object.values(POSSessionStatus),
      default: POSSessionStatus.OPEN,
      index: true
    },
    openedAt: {
      type: Date,
      default: Date.now,
      required: true
    },
    closedAt: {
      type: Date,
      default: null
    },
    openingNote: {
      type: String,
      default: null,
      maxlength: 500
    },
    closingNote: {
      type: String,
      default: null,
      maxlength: 500
    },
    salesCount: {
      type: Number,
      default: 0,
      min: 0
    },
    cashSalesMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    creditSalesMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    partialSalesMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    totalCollectedMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    totalSalesMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    cashboxSessionPublicId: {
      type: String,
      default: null
    },
    auditMetadata: {
      type: Schema.Types.Mixed,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'pos_sessions'
  }
);

// Indexes
POSSessionSchema.index({ businessPublicId: 1, status: 1 });
POSSessionSchema.index({ businessPublicId: 1, cashierPublicId: 1, status: 1 });
POSSessionSchema.index({ businessPublicId: 1, terminalPublicId: 1, status: 1 });

POSSessionSchema.methods.toPublic = function (): POSSessionPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    terminalPublicId: this.terminalPublicId,
    terminalName: this.terminalName || null,
    cashierPublicId: this.cashierPublicId,
    cashierName: this.cashierName || null,
    status: this.status,
    openedAt: this.openedAt.toISOString(),
    closedAt: this.closedAt ? this.closedAt.toISOString() : null,
    openingNote: this.openingNote || null,
    closingNote: this.closingNote || null,
    salesCount: this.salesCount,
    cashSalesMinor: this.cashSalesMinor,
    creditSalesMinor: this.creditSalesMinor,
    partialSalesMinor: this.partialSalesMinor,
    totalCollectedMinor: this.totalCollectedMinor,
    totalSalesMinor: this.totalSalesMinor,
    cashboxSessionPublicId: this.cashboxSessionPublicId || null,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const POSSessionModel: Model<IPOSSessionDocument> =
  mongoose.models.POSSession ||
  mongoose.model<IPOSSessionDocument>('POSSession', POSSessionSchema);
