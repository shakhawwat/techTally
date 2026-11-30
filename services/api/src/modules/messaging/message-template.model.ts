import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  TemplateType,
  TemplateLanguage,
  MessageTemplatePublic
} from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IMessageTemplateDocument extends Document {
  publicId: string; // tmpl_...
  businessPublicId: string; // biz_...
  templateType: TemplateType;
  language: TemplateLanguage;
  name: string;
  content: string;
  placeholders: string[];
  isSystemDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): MessageTemplatePublic;
}

const MessageTemplateSchema = new Schema<IMessageTemplateDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('tmpl'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    templateType: {
      type: String,
      enum: Object.values(TemplateType),
      required: true,
      index: true
    },
    language: {
      type: String,
      enum: Object.values(TemplateLanguage),
      default: TemplateLanguage.BN,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    placeholders: {
      type: [String],
      default: []
    },
    isSystemDefault: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

MessageTemplateSchema.index({ businessPublicId: 1, templateType: 1, language: 1 });

MessageTemplateSchema.methods.toPublic = function (): MessageTemplatePublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    templateType: this.templateType as TemplateType,
    language: this.language as TemplateLanguage,
    name: this.name,
    content: this.content,
    placeholders: this.placeholders,
    isSystemDefault: this.isSystemDefault,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : new Date().toISOString()
  };
};

export const MessageTemplateModel: Model<IMessageTemplateDocument> =
  mongoose.models.MessageTemplate || mongoose.model<IMessageTemplateDocument>('MessageTemplate', MessageTemplateSchema);
