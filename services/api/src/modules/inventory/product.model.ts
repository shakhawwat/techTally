import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  ProductPublic,
  ProductType,
  ProductStatus,
  UnitOfMeasurement
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IProductDocument extends Document {
  publicId: string;
  businessPublicId: string;
  name: string;
  nameBn?: string | null;
  description?: string | null;
  categoryPublicId?: string | null;
  brand?: string | null;
  sku: string;
  barcode?: string | null;
  productType: ProductType;
  unit: string;
  purchasePriceMinor: number;
  sellingPriceMinor: number;
  trackInventory: boolean;
  lowStockThreshold: number;
  status: ProductStatus;
  createdBy: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(categoryName?: string | null): ProductPublic;
}

const ProductSchema = new Schema<IProductDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('prd'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 150
    },
    nameBn: {
      type: String,
      trim: true,
      maxlength: 150,
      default: null
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null
    },
    categoryPublicId: {
      type: String,
      default: null,
      index: true
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 1,
      maxlength: 50
    },
    barcode: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null
    },
    productType: {
      type: String,
      enum: Object.values(ProductType),
      default: ProductType.PHYSICAL,
      index: true
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      default: UnitOfMeasurement.PIECE
    },
    purchasePriceMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    sellingPriceMinor: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    trackInventory: {
      type: Boolean,
      default: true,
      index: true
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0
    },
    status: {
      type: String,
      enum: Object.values(ProductStatus),
      default: ProductStatus.ACTIVE,
      index: true
    },
    createdBy: {
      type: String,
      required: true
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    collection: 'products'
  }
);

// Indexes
// Compound unique index ensuring SKU is unique per business tenant
ProductSchema.index({ businessPublicId: 1, sku: 1 }, { unique: true });
// Compound unique index ensuring barcode is unique per business tenant when present
ProductSchema.index(
  { businessPublicId: 1, barcode: 1 },
  { unique: true, partialFilterExpression: { barcode: { $type: 'string' } } }
);
// Scoped publicId lookup
ProductSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });
// Filter active products by category and status
ProductSchema.index({ businessPublicId: 1, status: 1, categoryPublicId: 1 });
ProductSchema.index({ businessPublicId: 1, trackInventory: 1, status: 1 });

ProductSchema.methods.toPublic = function (
  this: IProductDocument,
  categoryName?: string | null
): ProductPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    name: this.name,
    nameBn: this.nameBn,
    description: this.description,
    categoryId: this.categoryPublicId,
    categoryName: categoryName ?? null,
    brand: this.brand,
    sku: this.sku,
    barcode: this.barcode,
    productType: this.productType,
    unit: this.unit,
    purchasePriceMinor: this.purchasePriceMinor,
    sellingPriceMinor: this.sellingPriceMinor,
    trackInventory: this.trackInventory,
    lowStockThreshold: this.lowStockThreshold,
    status: this.status,
    createdBy: this.createdBy,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
    schemaVersion: this.schemaVersion
  };
};

export const ProductModel: Model<IProductDocument> =
  mongoose.models.Product || mongoose.model<IProductDocument>('Product', ProductSchema);
