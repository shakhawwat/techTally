import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  StockMovementPublic,
  StockMovementType,
  StockMovementStatus
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IStockMovementDocument extends Document {
  publicId: string;
  businessPublicId: string;
  productPublicId: string;
  locationPublicId: string;
  movementType: StockMovementType;
  quantityIn: number;
  quantityOut: number;
  unit: string;
  unitCostMinor: number;
  totalCostMinor: number;
  transactionDate: Date;
  sourceReference: string;
  idempotencyKey?: string | null;
  journalPublicId?: string | null;
  status: StockMovementStatus;
  reversalOfMovementPublicId?: string | null;
  reversedByMovementPublicId?: string | null;
  reason?: string | null;
  notes?: string | null;
  createdBy: string;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
  createdAt: Date;
  updatedAt: Date;
  toPublic(productName?: string, productSku?: string, locationName?: string): StockMovementPublic;
}

const StockMovementSchema = new Schema<IStockMovementDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('smv'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    productPublicId: {
      type: String,
      required: true,
      index: true
    },
    locationPublicId: {
      type: String,
      required: true,
      index: true
    },
    movementType: {
      type: String,
      enum: Object.values(StockMovementType),
      required: true,
      index: true
    },
    quantityIn: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    quantityOut: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    unit: {
      type: String,
      required: true,
      trim: true
    },
    unitCostMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    totalCostMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    transactionDate: {
      type: Date,
      required: true,
      default: () => new Date(),
      index: true
    },
    sourceReference: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      index: true
    },
    journalPublicId: {
      type: String,
      default: null,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(StockMovementStatus),
      default: StockMovementStatus.POSTED,
      index: true
    },
    reversalOfMovementPublicId: {
      type: String,
      default: null
    },
    reversedByMovementPublicId: {
      type: String,
      default: null
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null
    },
    createdBy: {
      type: String,
      required: true
    },
    auditMetadata: {
      ipAddress: { type: String },
      userAgent: { type: String }
    }
  },
  {
    timestamps: true,
    collection: 'stock_movements'
  }
);

// Indexes
StockMovementSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
StockMovementSchema.index({ businessPublicId: 1, productPublicId: 1, locationPublicId: 1 });
StockMovementSchema.index({ businessPublicId: 1, transactionDate: -1 });
StockMovementSchema.index({ businessPublicId: 1, sourceReference: 1 });
StockMovementSchema.index({ businessPublicId: 1, idempotencyKey: 1 }, { sparse: true });

StockMovementSchema.methods.toPublic = function (
  this: IStockMovementDocument,
  productName?: string,
  productSku?: string,
  locationName?: string
): StockMovementPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    productPublicId: this.productPublicId,
    productName,
    productSku,
    locationPublicId: this.locationPublicId,
    locationName,
    movementType: this.movementType,
    quantityIn: this.quantityIn,
    quantityOut: this.quantityOut,
    unit: this.unit,
    unitCostMinor: this.unitCostMinor,
    totalCostMinor: this.totalCostMinor,
    transactionDate: this.transactionDate.toISOString(),
    sourceReference: this.sourceReference,
    journalPublicId: this.journalPublicId,
    status: this.status,
    reversalOfMovementPublicId: this.reversalOfMovementPublicId,
    reversedByMovementPublicId: this.reversedByMovementPublicId,
    reason: this.reason,
    notes: this.notes,
    createdBy: this.createdBy,
    createdAt: this.createdAt.toISOString()
  };
};

export const StockMovementModel: Model<IStockMovementDocument> =
  mongoose.models.StockMovement ||
  mongoose.model<IStockMovementDocument>('StockMovement', StockMovementSchema);
