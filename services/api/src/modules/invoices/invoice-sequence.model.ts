import mongoose, { Schema, Document, Model } from 'mongoose';
import { generatePublicId } from '../../shared/id';

export interface IInvoiceSequenceDocument extends Document {
  publicId: string;
  businessPublicId: string;
  sequenceType: 'SALES' | 'PURCHASE';
  year: number;
  lastSequenceNumber: number;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSequenceSchema = new Schema<IInvoiceSequenceDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('seq'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    sequenceType: {
      type: String,
      required: true,
      enum: ['SALES', 'PURCHASE']
    },
    year: {
      type: Number,
      required: true
    },
    lastSequenceNumber: {
      type: Number,
      required: true,
      default: 0
    }
  },
  {
    timestamps: true,
    collection: 'invoice_sequences'
  }
);

// Unique compound index ensuring business + sequenceType + year concurrency uniqueness
InvoiceSequenceSchema.index(
  { businessPublicId: 1, sequenceType: 1, year: 1 },
  { unique: true }
);

export const InvoiceSequenceModel: Model<IInvoiceSequenceDocument> =
  mongoose.models.InvoiceSequence ||
  mongoose.model<IInvoiceSequenceDocument>('InvoiceSequence', InvoiceSequenceSchema);
