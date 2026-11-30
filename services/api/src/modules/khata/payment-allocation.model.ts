import mongoose, { Schema, Document, Model } from 'mongoose';
import { MinorUnitAmount, PaymentAllocationPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IPaymentAllocationDocument extends Document {
  publicId: string; // alc_...
  businessPublicId: string; // biz_...
  contactPublicId: string; // cnt_...
  paymentTransactionPublicId: string; // kht_... (Payment / Collection)
  creditTransactionPublicId: string; // kht_... (Credit sale / purchase)
  allocatedAmountMinor: MinorUnitAmount; // Amount in integer poisha
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): PaymentAllocationPublic;
}

const PaymentAllocationSchema = new Schema<IPaymentAllocationDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('alc'),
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
    paymentTransactionPublicId: {
      type: String,
      required: true,
      index: true
    },
    creditTransactionPublicId: {
      type: String,
      required: true,
      index: true
    },
    allocatedAmountMinor: {
      type: Number,
      required: true,
      min: 1
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    collection: 'payment_allocations'
  }
);

// Indexes
PaymentAllocationSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
PaymentAllocationSchema.index({ businessPublicId: 1, paymentTransactionPublicId: 1 });
PaymentAllocationSchema.index({ businessPublicId: 1, creditTransactionPublicId: 1 });

PaymentAllocationSchema.methods.toPublic = function (
  this: IPaymentAllocationDocument
): PaymentAllocationPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    contactId: this.contactPublicId,
    paymentTransactionId: this.paymentTransactionPublicId,
    creditTransactionId: this.creditTransactionPublicId,
    amount: this.allocatedAmountMinor,
    createdAt: this.createdAt.toISOString()
  };
};

export const PaymentAllocationModel: Model<IPaymentAllocationDocument> =
  mongoose.models.PaymentAllocation ||
  mongoose.model<IPaymentAllocationDocument>('PaymentAllocation', PaymentAllocationSchema);
