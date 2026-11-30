import mongoose, { Schema, Document, Model } from 'mongoose';
import { NoteCategory, NoteStatus, BusinessNotePublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IBusinessNoteDocument extends Document {
  publicId: string; // bn_...
  businessPublicId: string; // biz_...
  title: string;
  content: string;
  category: NoteCategory;
  isPinned: boolean;
  status: NoteStatus;
  createdByUserPublicId: string;
  updatedByUserPublicId: string;
  clientLocalId?: string | null;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): BusinessNotePublic;
}

const BusinessNoteSchema = new Schema<IBusinessNoteDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('bn'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
      index: true
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 10000
    },
    category: {
      type: String,
      enum: Object.values(NoteCategory),
      default: NoteCategory.GENERAL,
      index: true
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(NoteStatus),
      default: NoteStatus.ACTIVE,
      index: true
    },
    createdByUserPublicId: {
      type: String,
      required: true,
      index: true
    },
    updatedByUserPublicId: {
      type: String,
      required: true
    },
    clientLocalId: {
      type: String,
      trim: true,
      index: true
    },
    schemaVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Compound index for querying active/pinned notes within a business
BusinessNoteSchema.index({ businessPublicId: 1, status: 1, isPinned: -1, createdAt: -1 });
BusinessNoteSchema.index({ businessPublicId: 1, clientLocalId: 1 }, { sparse: true });

BusinessNoteSchema.methods.toPublic = function (): BusinessNotePublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    title: this.title,
    content: this.content,
    category: this.category as NoteCategory,
    isPinned: this.isPinned,
    status: this.status as NoteStatus,
    createdByUserPublicId: this.createdByUserPublicId,
    updatedByUserPublicId: this.updatedByUserPublicId,
    schemaVersion: this.schemaVersion,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString()
  };
};

export const BusinessNoteModel: Model<IBusinessNoteDocument> =
  mongoose.models.BusinessNote || mongoose.model<IBusinessNoteDocument>('BusinessNote', BusinessNoteSchema);
