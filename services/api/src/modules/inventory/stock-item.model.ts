import mongoose, { Schema, Document, Model } from 'mongoose';
import { StockItemPublic } from '@techytally/contracts';

export interface IStockItemDocument extends Document {
  businessPublicId: string;
  productPublicId: string;
  locationPublicId: string;
  currentQuantity: number;
  unit: string;
  averageCostMinor: number;
  totalValueMinor: number;
  openingQuantity: number;
  openingValueMinor: number;
  totalQuantityIn: number;
  totalQuantityOut: number;
  lastMovementDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  toPublic(
    productName: string,
    productSku: string,
    locationName: string,
    lowStockThreshold: number,
    categoryName?: string | null
  ): StockItemPublic;
}

const StockItemSchema = new Schema<IStockItemDocument>(
  {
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
    currentQuantity: {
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
    averageCostMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    totalValueMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    openingQuantity: {
      type: Number,
      default: 0,
      min: 0
    },
    openingValueMinor: {
      type: Number,
      default: 0,
      min: 0
    },
    totalQuantityIn: {
      type: Number,
      default: 0,
      min: 0
    },
    totalQuantityOut: {
      type: Number,
      default: 0,
      min: 0
    },
    lastMovementDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'stock_items'
  }
);

// Unique compound index per (business, product, location)
StockItemSchema.index(
  { businessPublicId: 1, productPublicId: 1, locationPublicId: 1 },
  { unique: true }
);
StockItemSchema.index({ businessPublicId: 1, currentQuantity: 1 });

StockItemSchema.methods.toPublic = function (
  this: IStockItemDocument,
  productName: string,
  productSku: string,
  locationName: string,
  lowStockThreshold: number,
  categoryName?: string | null
): StockItemPublic {
  return {
    productPublicId: this.productPublicId,
    productName,
    productSku,
    categoryName: categoryName ?? null,
    locationPublicId: this.locationPublicId,
    locationName,
    currentQuantity: this.currentQuantity,
    unit: this.unit,
    averageCostMinor: this.averageCostMinor,
    totalValueMinor: this.totalValueMinor,
    lowStockThreshold,
    isLowStock: this.currentQuantity > 0 && this.currentQuantity <= lowStockThreshold,
    isOutOfStock: this.currentQuantity <= 0,
    lastMovementDate: this.lastMovementDate ? this.lastMovementDate.toISOString() : null
  };
};

export const StockItemModel: Model<IStockItemDocument> =
  mongoose.models.StockItem || mongoose.model<IStockItemDocument>('StockItem', StockItemSchema);
