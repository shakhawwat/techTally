import mongoose, { Schema, Document, Model } from 'mongoose';
import { CashTransactionType, MinorUnitAmount } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface ICashVoucherDocument extends Document {
  publicId: string; // csh_...
  businessPublicId: string; // biz_...
  sessionPublicId?: string | null; // cses_...
  journalEntryPublicId: string; // jrn_...
  type: CashTransactionType;
  amountPoisha: MinorUnitAmount;
  cashAccountPublicId: string;
  contraAccountPublicId: string;
  expenseCategoryPublicId?: string | null;
  expenseCategoryCode?: string | null;
  description: string;
  receiptNumber?: string | null;
  payeeOrPayerName?: string | null;
  transactionDate: Date;
  createdByUserPublicId: string;
  isReversed: boolean;
  reversalReason?: string | null;
  reversalJournalPublicId?: string | null;
  idempotencyKey?: string | null;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const CashVoucherSchema = new Schema<ICashVoucherDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('csh'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    sessionPublicId: {
      type: String,
      default: null,
      index: true
    },
    journalEntryPublicId: {
      type: String,
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: Object.values(CashTransactionType),
      required: true,
      index: true
    },
    amountPoisha: {
      type: Number,
      required: true,
      min: 1
    },
    cashAccountPublicId: {
      type: String,
      required: true,
      index: true
    },
    contraAccountPublicId: {
      type: String,
      required: true,
      index: true
    },
    expenseCategoryPublicId: {
      type: String,
      default: null
    },
    expenseCategoryCode: {
      type: String,
      default: null
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    receiptNumber: {
      type: String,
      trim: true,
      maxlength: 100
    },
    payeeOrPayerName: {
      type: String,
      trim: true,
      maxlength: 150
    },
    transactionDate: {
      type: Date,
      required: true,
      index: true
    },
    createdByUserPublicId: {
      type: String,
      required: true,
      index: true
    },
    isReversed: {
      type: Boolean,
      default: false,
      index: true
    },
    reversalReason: {
      type: String,
      default: null,
      maxlength: 500
    },
    reversalJournalPublicId: {
      type: String,
      default: null
    },
    idempotencyKey: {
      type: String,
      maxlength: 128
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
    collection: 'cash_vouchers'
  }
);

CashVoucherSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
CashVoucherSchema.index({ businessPublicId: 1, journalEntryPublicId: 1 }, { unique: true });
CashVoucherSchema.index(
  { businessPublicId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } }
  }
);
CashVoucherSchema.index({ businessPublicId: 1, transactionDate: -1 });

export const CashVoucherModel: Model<ICashVoucherDocument> =
  mongoose.models.CashVoucher || mongoose.model<ICashVoucherDocument>('CashVoucher', CashVoucherSchema);
