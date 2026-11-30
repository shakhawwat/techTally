import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  CurrencyCode,
  InvoiceStatus,
  InvoicePaymentStatus,
  SalePaymentType,
  SalesInvoicePublic,
  InvoiceLineItemPublic,
  MinorUnitAmount
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface ISalesLineItemDocument {
  productPublicId?: string | null;
  productName: string;
  sku?: string | null;
  quantity: number;
  unit: string;
  unitPriceMinor: MinorUnitAmount;
  lineDiscountMinor: MinorUnitAmount;
  lineTaxMinor: MinorUnitAmount;
  lineTotalMinor: MinorUnitAmount;
}

export interface ISalesInvoiceDocument extends Document {
  publicId: string; // sinv_...
  businessPublicId: string; // biz_...
  invoiceNumber: string; // SALE-2026-000001
  customerPublicId?: string | null;
  customerName?: string | null;
  invoiceDate: Date;
  dueDate: Date;
  currency: CurrencyCode;
  paymentType: SalePaymentType;
  lineItems: ISalesLineItemDocument[];
  subtotalMinor: MinorUnitAmount;
  discountMinor: MinorUnitAmount;
  taxMinor: MinorUnitAmount;
  totalMinor: MinorUnitAmount;
  paidMinor: MinorUnitAmount;
  outstandingMinor: MinorUnitAmount;
  invoiceStatus: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  description?: string | null;
  journalPublicId?: string | null;
  cogsJournalPublicId?: string | null;
  inventoryMovementReferences: string[];
  khataTransactionPublicId?: string | null;
  cashTransactionPublicId?: string | null;
  sourceReference?: string | null;
  idempotencyKey?: string | null;
  createdBy: string;
  issuedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  issuedAt?: Date | null;
  schemaVersion: number;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
  toPublic(): SalesInvoicePublic;
}

const SalesLineItemSchema = new Schema<ISalesLineItemDocument>(
  {
    productPublicId: { type: String, default: null },
    productName: { type: String, required: true },
    sku: { type: String, default: null },
    quantity: { type: Number, required: true, min: 0.001 },
    unit: { type: String, required: true, default: 'PIECE' },
    unitPriceMinor: { type: Number, required: true, min: 0 },
    lineDiscountMinor: { type: Number, required: true, default: 0, min: 0 },
    lineTaxMinor: { type: Number, required: true, default: 0, min: 0 },
    lineTotalMinor: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const SalesInvoiceSchema = new Schema<ISalesInvoiceDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('sinv'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    invoiceNumber: {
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
    invoiceDate: {
      type: Date,
      required: true,
      default: () => new Date()
    },
    dueDate: {
      type: Date,
      required: true,
      default: () => new Date()
    },
    currency: {
      type: String,
      enum: Object.values(CurrencyCode),
      default: CurrencyCode.BDT
    },
    paymentType: {
      type: String,
      enum: Object.values(SalePaymentType),
      required: true,
      default: SalePaymentType.CASH
    },
    lineItems: {
      type: [SalesLineItemSchema],
      required: true
    },
    subtotalMinor: {
      type: Number,
      required: true,
      min: 0
    },
    discountMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    taxMinor: {
      type: Number,
      required: true,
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
      default: 0,
      min: 0
    },
    outstandingMinor: {
      type: Number,
      required: true,
      min: 0
    },
    invoiceStatus: {
      type: String,
      enum: Object.values(InvoiceStatus),
      required: true,
      default: InvoiceStatus.DRAFT,
      index: true
    },
    paymentStatus: {
      type: String,
      enum: Object.values(InvoicePaymentStatus),
      required: true,
      default: InvoicePaymentStatus.UNPAID,
      index: true
    },
    description: {
      type: String,
      default: null
    },
    journalPublicId: {
      type: String,
      default: null
    },
    cogsJournalPublicId: {
      type: String,
      default: null
    },
    inventoryMovementReferences: {
      type: [String],
      default: []
    },
    khataTransactionPublicId: {
      type: String,
      default: null
    },
    cashTransactionPublicId: {
      type: String,
      default: null
    },
    sourceReference: {
      type: String,
      default: null
    },
    idempotencyKey: {
      type: String,
      default: null,
      index: true
    },
    createdBy: {
      type: String,
      required: true
    },
    issuedBy: {
      type: String,
      default: null
    },
    issuedAt: {
      type: Date,
      default: null
    },
    schemaVersion: {
      type: Number,
      default: 1
    },
    auditMetadata: {
      ipAddress: { type: String },
      userAgent: { type: String }
    }
  },
  {
    timestamps: true,
    collection: 'sales_invoices'
  }
);

// Business-scoped unique invoice number index
SalesInvoiceSchema.index(
  { businessPublicId: 1, invoiceNumber: 1 },
  { unique: true }
);

// Idempotency constraint per business
SalesInvoiceSchema.index(
  { businessPublicId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

SalesInvoiceSchema.methods.toPublic = function (): SalesInvoicePublic {
  return {
    publicId: this.publicId,
    businessPublicId: this.businessPublicId,
    invoiceNumber: this.invoiceNumber,
    customerPublicId: this.customerPublicId || null,
    customerName: this.customerName || null,
    invoiceDate: this.invoiceDate.toISOString(),
    dueDate: this.dueDate.toISOString(),
    currency: this.currency,
    paymentType: this.paymentType,
    lineItems: this.lineItems.map((li: ISalesLineItemDocument): InvoiceLineItemPublic => ({
      productPublicId: li.productPublicId || null,
      productName: li.productName,
      sku: li.sku || null,
      quantity: li.quantity,
      unit: li.unit,
      unitPriceMinor: li.unitPriceMinor,
      lineDiscountMinor: li.lineDiscountMinor,
      lineTaxMinor: li.lineTaxMinor,
      lineTotalMinor: li.lineTotalMinor
    })),
    subtotalMinor: this.subtotalMinor,
    discountMinor: this.discountMinor,
    taxMinor: this.taxMinor,
    totalMinor: this.totalMinor,
    paidMinor: this.paidMinor,
    outstandingMinor: this.outstandingMinor,
    invoiceStatus: this.invoiceStatus,
    paymentStatus: this.paymentStatus,
    description: this.description || null,
    journalPublicId: this.journalPublicId || null,
    cogsJournalPublicId: this.cogsJournalPublicId || null,
    inventoryMovementReferences: this.inventoryMovementReferences || [],
    khataTransactionPublicId: this.khataTransactionPublicId || null,
    cashTransactionPublicId: this.cashTransactionPublicId || null,
    sourceReference: this.sourceReference || null,
    idempotencyKey: this.idempotencyKey || null,
    createdBy: this.createdBy,
    issuedBy: this.issuedBy || null,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
    issuedAt: this.issuedAt ? this.issuedAt.toISOString() : null
  };
};

export const SalesInvoiceModel: Model<ISalesInvoiceDocument> =
  mongoose.models.SalesInvoice ||
  mongoose.model<ISalesInvoiceDocument>('SalesInvoice', SalesInvoiceSchema);
