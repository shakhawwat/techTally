import mongoose, { Schema, Document, Model } from 'mongoose';
import { POSTerminalStatus, POSTerminalPublic } from '@techytally/contracts';
import { generatePublicId } from '../../shared/id';

export interface IPOSTerminalDocument extends Document {
  publicId: string;
  businessPublicId: string;
  terminalName: string;
  locationPublicId?: string | null;
  status: POSTerminalStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  toPublic(): POSTerminalPublic;
}

const POSTerminalSchema = new Schema<IPOSTerminalDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      default: () => generatePublicId('trm'),
      index: true
    },
    businessPublicId: {
      type: String,
      required: true,
      index: true
    },
    terminalName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100
    },
    locationPublicId: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: Object.values(POSTerminalStatus),
      default: POSTerminalStatus.ACTIVE,
      index: true
    },
    createdBy: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'pos_terminals'
  }
);

// Compound index to ensure terminalName is unique per business
POSTerminalSchema.index({ businessPublicId: 1, terminalName: 1 }, { unique: true });

POSTerminalSchema.methods.toPublic = function (): POSTerminalPublic {
  return {
    id: this.publicId,
    businessId: this.businessPublicId,
    terminalName: this.terminalName,
    locationPublicId: this.locationPublicId || null,
    status: this.status,
    createdBy: this.createdBy,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

export const POSTerminalModel: Model<IPOSTerminalDocument> =
  mongoose.models.POSTerminal ||
  mongoose.model<IPOSTerminalDocument>('POSTerminal', POSTerminalSchema);
