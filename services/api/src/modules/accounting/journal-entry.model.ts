import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  CurrencyCode,
  JournalStatus,
  JournalSourceType,
  JournalEntryPublic,
  MinorUnitAmount
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IJournalLineDocument {
  lineNumber: number;
  accountPublicId: string; // acc_...
  accountCode: string;
  accountName: string;
  debitAmount: MinorUnitAmount; // integer minor units (poisha)
  creditAmount: MinorUnitAmount; // integer minor units (poisha)
  contactPublicId?: string | null;
  description?: string;
}

export interface IJournalEntryDocument extends Document {
  publicId: string; // jrn_...
  businessPublicId: string; // biz_...
  entryNumber: number; // sequential sequence within business
  transactionDate: Date;
  postingTimestamp: Date;
  sourceType: JournalSourceType;
  sourceReference: string;
  description: string;
  currency: CurrencyCode;
  totalDebit: MinorUnitAmount;
  totalCredit: MinorUnitAmount;
  lines: IJournalLineDocument[];
  status: JournalStatus;
  reversalOfJournalPublicId?: string | null;
  reversedByJournalPublicId?: string | null;
  reversalReason?: string | null;
  idempotencyKey?: string | null;
  idempotencyPayloadHash?: string | null;
  createdByUserPublicId: string;
  auditMetadata: {
    ipAddress?: string;
    userAgent?: string;
  };
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): JournalEntryPublic;
}

const JournalLineSchema = new Schema<IJournalLineDocument>(
  {
    lineNumber: {
      type: Number,
      required: true,
      min: 1
    },
    accountPublicId: {
      type: String,
      required: true,
      index: true
    },
    accountCode: {
      type: String,
      required: true
    },
    accountName: {
      type: String,
      required: true
    },
    debitAmount: {
      type: Number,
      required: true,
      min: 0
    },
    creditAmount: {
      type: Number,
      required: true,
      min: 0
    },
    contactPublicId: {
      type: String,
      default: null
    },
    description: {
      type: String,
      maxlength: 300
    }
  },
  { _id: false }
);

const JournalEntrySchema = new Schema<IJournalEntryDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('jrn'),
      index: true
    },
    businessPublicId: {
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
    postingTimestamp: {
      type: Date,
      required: true,
      default: () => new Date(),
      index: true
    },
    sourceType: {
      type: String,
      enum: Object.values(JournalSourceType),
      required: true,
      index: true
    },
    sourceReference: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    currency: {
      type: String,
      enum: Object.values(CurrencyCode),
      default: CurrencyCode.BDT
    },
    totalDebit: {
      type: Number,
      required: true,
      min: 0
    },
    totalCredit: {
      type: Number,
      required: true,
      min: 0
    },
    lines: {
      type: [JournalLineSchema],
      required: true,
      validate: {
        validator: (v: IJournalLineDocument[]) => Array.isArray(v) && v.length >= 2,
        message: 'A journal entry must contain at least two lines.'
      }
    },
    status: {
      type: String,
      enum: Object.values(JournalStatus),
      default: JournalStatus.POSTED,
      index: true
    },
    reversalOfJournalPublicId: {
      type: String,
      default: null,
      index: true
    },
    reversedByJournalPublicId: {
      type: String,
      default: null
    },
    reversalReason: {
      type: String,
      maxlength: 500
    },
    idempotencyKey: {
      type: String,
      maxlength: 128
    },
    idempotencyPayloadHash: {
      type: String,
      maxlength: 64
    },
    createdByUserPublicId: {
      type: String,
      required: true,
      index: true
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
    collection: 'journal_entries'
  }
);

// Indexes
// Compound unique index ensuring entry numbers are sequential per business
JournalEntrySchema.index({ businessPublicId: 1, entryNumber: 1 }, { unique: true });
// Compound unique index ensuring publicId lookup is scoped to business
JournalEntrySchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
// Unique idempotency key per business tenant (sparse because manual/internal operations may omit it)
JournalEntrySchema.index(
  { businessPublicId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
// Unique sourceReference per business to protect against duplicate posting from same business source
JournalEntrySchema.index(
  { businessPublicId: 1, sourceType: 1, sourceReference: 1 },
  { unique: true }
);
// Chronological queries and ledger aggregations
JournalEntrySchema.index({ businessPublicId: 1, transactionDate: -1, entryNumber: -1 });
JournalEntrySchema.index({ businessPublicId: 1, 'lines.accountPublicId': 1, transactionDate: 1 });
// Protect against duplicate reversal of same journal
JournalEntrySchema.index(
  { businessPublicId: 1, reversalOfJournalPublicId: 1 },
  {
    unique: true,
    partialFilterExpression: { reversalOfJournalPublicId: { $type: 'string' } }
  }
);

JournalEntrySchema.methods.toPublic = function (this: IJournalEntryDocument): JournalEntryPublic {
  const datePart = this.transactionDate.toISOString().split('T')[0] || '';
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    entryNumber: this.entryNumber,
    transactionDate: datePart,
    postingTimestamp: this.postingTimestamp.toISOString(),
    sourceType: this.sourceType,
    sourceReference: this.sourceReference,
    description: this.description,
    currency: this.currency,
    totalDebit: this.totalDebit,
    totalCredit: this.totalCredit,
    lines: this.lines.map((line: IJournalLineDocument) => ({
      lineNumber: line.lineNumber,
      accountId: line.accountPublicId,
      accountCode: line.accountCode,
      accountName: line.accountName,
      debitAmount: line.debitAmount,
      creditAmount: line.creditAmount,
      contactId: line.contactPublicId,
      description: line.description
    })),
    status: this.status,
    reversalOfJournalId: this.reversalOfJournalPublicId,
    reversedByJournalId: this.reversedByJournalPublicId,
    reversalReason: this.reversalReason,
    idempotencyKey: this.idempotencyKey,
    createdAt: this.createdAt.toISOString()
  };
};

export const JournalEntryModel: Model<IJournalEntryDocument> =
  mongoose.models.JournalEntry ||
  mongoose.model<IJournalEntryDocument>('JournalEntry', JournalEntrySchema);
