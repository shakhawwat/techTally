import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  POSCheckoutType,
  POSCheckoutPublic,
  POSCartLineResult
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IPOSCheckoutDocument extends Document {
  publicId: string;
  businessPublicId: string;
  terminalPublicId?: string | null;
  terminalName?: string | null;
  sessionPublicId?: string | null;
  salesInvoicePublicId: string;
  invoiceNumber: string;
  receiptNumber: string;
  customerPublicId?: string | null;
  customerName?: string | null;
  cashierPublicId: string;
  cashierName?: string | null;
  checkoutType: POSCheckoutType;
  paymentStatus: string;
  transactionDate: Date;
  idempotencyKey?: string | null;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidMinor: number;
  changeDueMinor: number;
  outstandingMinor: number;
  lineItems: POSCartLineResult[];
  auditMetadata?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): POSCheckoutPublic;
}

const POSCheckoutLineItemSchema = new Schema(
  {
    productPublicId: { type: String, default: null },
    productName: { type: String, required: true },
    sku: { type: String, default: null },
    quantity: { type: Number, required: true, min: 0.0001 },
    unit: { type: String, required: true, default: 'PIECE' },
    unitPriceMinor: { type: Number, required: true, min: 0 },
    lineDiscountMinor: { type: Number, default: 0, min: 0 },
    lineTaxMinor: { type: Number, default: 0, min: 0 },
    lineTotalMinor: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const POSCheckoutSchema = new Schema<IPOSCheckoutDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('pchk'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    terminalPublicId: {
      type: String,
      default: null,
      index: true
    },
    terminalName: {
      type: String,
      default: null
    },
    sessionPublicId: {
      type: String,
      default: null,
      index: true
    },
    salesInvoicePublicId: {
      type: String,
      required: true,
      index: true
    },
    invoiceNumber: {
      type: String,
      required: true,
      index: true
    },
    receiptNumber: {
      type: String,
      required: true,
      index: true
    },
    customerPublicId: {
      type: String,
      default: null,
      index: true
    },
    customerName: {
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
    checkoutType: {
      type: String,
      enum: Object.values(POSCheckoutType),
      required: true,
      index: true
    },
    paymentStatus: {
      type: String,
      required: true,
      index: true
    },
    transactionDate: {
      type: Date,
      default: Date.now,
      required: true
    },
    idempotencyKey: {
      type: String,
      default: undefined
    },
    subtotalMinor: {
      type: Number,
      required: true,
      min: 0
    },
    discountMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    taxMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    totalMinor: {
      type: Number,
      required: true,
      min: 0
    },
    paidMinor: {
      type: Number,
      required: true,
      min: 0
    },
    changeDueMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    outstandingMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    lineItems: [POSCheckoutLineItemSchema],
    auditMetadata: {
      type: Schema.Types.Mixed,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'pos_checkouts'
  }
);

// Unique compound indexes
POSCheckoutSchema.index({ businessPublicId: 1, receiptNumber: 1 }, { unique: true });
POSCheckoutSchema.index(
  { businessPublicId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
POSCheckoutSchema.index({ businessPublicId: 1, transactionDate: -1 });

POSCheckoutSchema.methods.toPublic = function (): POSCheckoutPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    terminalPublicId: this.terminalPublicId || null,
    terminalName: this.terminalName || null,
    sessionPublicId: this.sessionPublicId || null,
    salesInvoicePublicId: this.salesInvoicePublicId,
    invoiceNumber: this.invoiceNumber,
    receiptNumber: this.receiptNumber,
    customerPublicId: this.customerPublicId || null,
    customerName: this.customerName || null,
    cashierPublicId: this.cashierPublicId,
    cashierName: this.cashierName || null,
    checkoutType: this.checkoutType,
    paymentStatus: this.paymentStatus,
    transactionDate: this.transactionDate.toISOString(),
    subtotalMinor: this.subtotalMinor,
    discountMinor: this.discountMinor,
    taxMinor: this.taxMinor,
    totalMinor: this.totalMinor,
    paidMinor: this.paidMinor,
    changeDueMinor: this.changeDueMinor,
    outstandingMinor: this.outstandingMinor,
    lineItems: this.lineItems,
    createdAt: this.createdAt.toISOString()
  };
};

export const POSCheckoutModel: Model<IPOSCheckoutDocument> =
  mongoose.models.POSCheckout ||
  mongoose.model<IPOSCheckoutDocument>('POSCheckout', POSCheckoutSchema);
