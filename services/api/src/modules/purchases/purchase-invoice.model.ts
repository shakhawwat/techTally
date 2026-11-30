import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  CurrencyCode,
  InvoiceStatus,
  InvoicePaymentStatus,
  PurchasePaymentType,
  PurchaseInvoicePublic,
  InvoiceLineItemPublic,
  MinorUnitAmount
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IPurchaseLineItemDocument {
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

export interface IPurchaseInvoiceDocument extends Document {
  publicId: string; // pinv_...
  businessPublicId: string; // biz_...
  invoiceNumber: string; // PUR-2026-000001
  supplierPublicId?: string | null;
  supplierName?: string | null;
  supplierInvoiceReference?: string | null;
  purchaseDate: Date;
  dueDate: Date;
  currency: CurrencyCode;
  paymentType: PurchasePaymentType;
  lineItems: IPurchaseLineItemDocument[];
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
  toPublic(): PurchaseInvoicePublic;
}

const PurchaseLineItemSchema = new Schema<IPurchaseLineItemDocument>(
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

const PurchaseInvoiceSchema = new Schema<IPurchaseInvoiceDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('pinv'),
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
    supplierPublicId: {
      type: String,
      default: null,
      index: true
    },
    supplierName: {
      type: String,
      default: null
    },
    supplierInvoiceReference: {
      type: String,
      default: null
    },
    purchaseDate: {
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
      enum: Object.values(PurchasePaymentType),
      required: true,
      default: PurchasePaymentType.CASH
    },
    lineItems: {
      type: [PurchaseLineItemSchema],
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
    collection: 'purchase_invoices'
  }
);

// Business-scoped unique invoice number index
PurchaseInvoiceSchema.index(
  { businessPublicId: 1, invoiceNumber: 1 },
  { unique: true }
);

// Idempotency constraint per business
PurchaseInvoiceSchema.index(
  { businessPublicId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

PurchaseInvoiceSchema.methods.toPublic = function (): PurchaseInvoicePublic {
  return {
    publicId: this.publicId,
    businessPublicId: this.businessPublicId,
    invoiceNumber: this.invoiceNumber,
    supplierPublicId: this.supplierPublicId || null,
    supplierName: this.supplierName || null,
    supplierInvoiceReference: this.supplierInvoiceReference || null,
    purchaseDate: this.purchaseDate.toISOString(),
    dueDate: this.dueDate.toISOString(),
    currency: this.currency,
    paymentType: this.paymentType,
    lineItems: this.lineItems.map((li: IPurchaseLineItemDocument): InvoiceLineItemPublic => ({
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

export const PurchaseInvoiceModel: Model<IPurchaseInvoiceDocument> =
  mongoose.models.PurchaseInvoice ||
  mongoose.model<IPurchaseInvoiceDocument>('PurchaseInvoice', PurchaseInvoiceSchema);
