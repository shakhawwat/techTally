import mongoose, { Schema, Document, Model } from 'mongoose';
import { ProductCategoryPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IProductCategoryDocument extends Document {
  publicId: string;
  businessPublicId: string;
  name: string;
  description?: string | null;
  parentCategoryPublicId?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
  toPublic(): ProductCategoryPublic;
}

const ProductCategorySchema = new Schema<IProductCategoryDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('cat'),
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
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null
    },
    parentCategoryPublicId: {
      type: String,
      default: null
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
    collection: 'product_categories'
  }
);

// Compound unique index ensuring category names are unique per business tenant
ProductCategorySchema.index({ businessPublicId: 1, name: 1 }, { unique: true });
ProductCategorySchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });

ProductCategorySchema.methods.toPublic = function (this: IProductCategoryDocument): ProductCategoryPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    name: this.name,
    description: this.description,
    parentCategoryId: this.parentCategoryPublicId,
    status: this.status,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const ProductCategoryModel: Model<IProductCategoryDocument> =
  mongoose.models.ProductCategory ||
  mongoose.model<IProductCategoryDocument>('ProductCategory', ProductCategorySchema);
