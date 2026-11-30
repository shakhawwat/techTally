import mongoose, { Schema, Document, Model } from 'mongoose';
import { KhataTransactionType, MinorUnitAmount, KhataStatementEntryPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IKhataTransactionDocument extends Document {
  publicId: string; // kht_...
  businessPublicId: string; // biz_...
  contactPublicId: string; // cnt_...
  journalPublicId: string; // jrn_...
  entryNumber: number;
  transactionDate: Date;
  transactionType: KhataTransactionType;
  description: string;
  amountMinor: MinorUnitAmount; // The transaction magnitude in poisha
  moneyReceivedMinor: MinorUnitAmount; // Inflow from customer
  moneyPaidMinor: MinorUnitAmount; // Outflow to supplier
  sourceReference: string;
  idempotencyKey?: string | null;
  status: 'POSTED' | 'REVERSED';
  reversalOfTransactionPublicId?: string | null;
  reversedByTransactionPublicId?: string | null;
  createdByUserPublicId: string;
  auditMetadata: {
    ipAddress?: string;
    userAgent?: string;
  };
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(runningBalance?: MinorUnitAmount): KhataStatementEntryPublic;
}

const KhataTransactionSchema = new Schema<IKhataTransactionDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('kht'),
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
    journalPublicId: {
      type: String,
      required: true,
      index: true
    },
    entryNumber: {
      type: Number,
      required: true
    },
    transactionDate: {
      type: Date,
      required: true,
      index: true
    },
    transactionType: {
      type: String,
      enum: Object.values(KhataTransactionType),
      required: true,
      index: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 0
    },
    moneyReceivedMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    moneyPaidMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    sourceReference: {
      type: String,
      required: true,
      trim: true
    },
    idempotencyKey: {
      type: String,
      maxlength: 128
    },
    status: {
      type: String,
      enum: ['POSTED', 'REVERSED'],
      default: 'POSTED',
      index: true
    },
    reversalOfTransactionPublicId: {
      type: String,
      default: null,
      index: true
    },
    reversedByTransactionPublicId: {
      type: String,
      default: null
    },
    createdByUserPublicId: {
      type: String,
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
    collection: 'khata_transactions'
  }
);

// Indexes
// Scoped primary lookup
KhataTransactionSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
// Contact ledger query index (chronological statement)
KhataTransactionSchema.index({ businessPublicId: 1, contactPublicId: 1, transactionDate: 1, entryNumber: 1 });
// Idempotency lookup
KhataTransactionSchema.index(
  { businessPublicId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
// Reversal lookup
KhataTransactionSchema.index(
  { businessPublicId: 1, reversalOfTransactionPublicId: 1 },
  { unique: true, partialFilterExpression: { reversalOfTransactionPublicId: { $type: 'string' } } }
);

KhataTransactionSchema.methods.toPublic = function (
  this: IKhataTransactionDocument,
  runningBalance: MinorUnitAmount = 0
): KhataStatementEntryPublic {
  return {
    id: this.publicId,
    journalId: this.journalPublicId,
    entryNumber: this.entryNumber,
    transactionDate: this.transactionDate.toISOString().split('T')[0] || '',
    transactionType: this.transactionType,
    description: this.description,
    amount: this.amountMinor,
    moneyReceived: this.moneyReceivedMinor,
    moneyPaid: this.moneyPaidMinor,
    runningBalance,
    status: this.status,
    reversalOfTransactionId: this.reversalOfTransactionPublicId,
    reversedByTransactionId: this.reversedByTransactionPublicId,
    createdAt: this.createdAt.toISOString()
  };
};

export const KhataTransactionModel: Model<IKhataTransactionDocument> =
  mongoose.models.KhataTransaction ||
  mongoose.model<IKhataTransactionDocument>('KhataTransaction', KhataTransactionSchema);
