import mongoose, { Schema, Document, Model } from 'mongoose';
import { StockLocationPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IStockLocationDocument extends Document {
  publicId: string;
  businessPublicId: string;
  name: string;
  code: string;
  isDefault: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
  toPublic(): StockLocationPublic;
}

const StockLocationSchema = new Schema<IStockLocationDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('loc'),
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
      maxlength: 100
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 30
    },
    isDefault: {
      type: Boolean,
      default: false,
      index: true
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
      index: true
    }
  },
  {
    timestamps: true,
    collection: 'stock_locations'
  }
);

StockLocationSchema.index({ businessPublicId: 1, code: 1 }, { unique: true });
StockLocationSchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });

StockLocationSchema.methods.toPublic = function (this: IStockLocationDocument): StockLocationPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    name: this.name,
    code: this.code,
    isDefault: this.isDefault,
    status: this.status,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const StockLocationModel: Model<IStockLocationDocument> =
  mongoose.models.StockLocation ||
  mongoose.model<IStockLocationDocument>('StockLocation', StockLocationSchema);
