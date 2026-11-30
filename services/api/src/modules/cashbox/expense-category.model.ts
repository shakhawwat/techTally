import mongoose, { Schema, Document, Model } from 'mongoose';
import { ExpenseCategoryPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IExpenseCategoryDocument extends Document {
  publicId: string; // expcat_...
  businessPublicId: string; // biz_...
  name: string;
  nameBn: string;
  code: string;
  linkedAccountPublicId: string; // acc_... (typically 6000 Operating Expenses)
  isActive: boolean;
  isSystemDefault: boolean;
  description?: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): ExpenseCategoryPublic;
}

export interface DefaultCategoryTemplate {
  name: string;
  nameBn: string;
  code: string;
  description: string;
}

export const DEFAULT_EXPENSE_CATEGORIES: DefaultCategoryTemplate[] = [
  {
    name: 'Rent',
    nameBn: 'দোকান ভাড়া',
    code: 'RENT',
    description: 'Shop, warehouse or office commercial rent'
  },
  {
    name: 'Utilities',
    nameBn: 'বিদ্যুৎ ও ইউটিলিটি',
    code: 'UTILITIES',
    description: 'Electricity, water, gas, and broadband internet bills'
  },
  {
    name: 'Salary',
    nameBn: 'কর্মচারী বেতন',
    code: 'SALARY',
    description: 'Staff wages, daily worker wages, and operational labor'
  },
  {
    name: 'Transport',
    nameBn: 'যাতায়াত ও পরিবহন',
    code: 'TRANSPORT',
    description: 'Courier, van fare, shipping, and merchandise transport'
  },
  {
    name: 'Tea / Snacks',
    nameBn: 'চা-নাস্তা ও আপ্যায়ন',
    code: 'SNACKS',
    description: 'Customer entertainment, daily tea, snacks, and refreshments'
  },
  {
    name: 'Office Supplies',
    nameBn: 'দোকানের সরঞ্জাম ও খাতা',
    code: 'SUPPLIES',
    description: 'Stationery, packing materials, bags, tape, receipt paper'
  },
  {
    name: 'Maintenance',
    nameBn: 'মেরামত ও রক্ষণাবেক্ষণ',
    code: 'MAINTENANCE',
    description: 'Equipment repair, electrical servicing, painting, shop fixtures'
  },
  {
    name: 'Other',
    nameBn: 'অন্যান্য খরচ',
    code: 'OTHER',
    description: 'Miscellaneous day-to-day petty operational cash expenses'
  }
];

const ExpenseCategorySchema = new Schema<IExpenseCategoryDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('expcat'),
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
    nameBn: {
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
      maxlength: 50
    },
    linkedAccountPublicId: {
      type: String,
      required: true,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    isSystemDefault: {
      type: Boolean,
      default: false
    },
    description: {
      type: String,
      maxlength: 300
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    collection: 'expense_categories'
  }
);

// Unique category code within business
ExpenseCategorySchema.index({ businessPublicId: 1, code: 1 }, { unique: true });
ExpenseCategorySchema.index({ businessPublicId: 1, publicId: 1 }, { unique: true });

ExpenseCategorySchema.methods.toPublic = function (this: IExpenseCategoryDocument): ExpenseCategoryPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    name: this.name,
    nameBn: this.nameBn,
    code: this.code,
    linkedAccountId: this.linkedAccountPublicId,
    isActive: this.isActive,
    isSystemDefault: this.isSystemDefault,
    description: this.description,
    createdAt: this.createdAt.toISOString()
  };
};

export const ExpenseCategoryModel: Model<IExpenseCategoryDocument> =
  mongoose.models.ExpenseCategory || mongoose.model<IExpenseCategoryDocument>('ExpenseCategory', ExpenseCategorySchema);
