import { ClientSession } from 'mongoose';
import { InvoiceSequenceModel } from './invoice-sequence.model';

export class InvoiceSequenceService {
  /**
   * Generates the next atomic, business-scoped, gapless sequence invoice number.
   * Format: SALE-YYYY-XXXXXX or PUR-YYYY-XXXXXX
   * Example: SALE-2026-000001
   */
  public static async nextInvoiceNumber(
    businessPublicId: string,
    sequenceType: 'SALES' | 'PURCHASE',
    year: number = new Date().getFullYear(),
    session?: ClientSession
  ): Promise<string> {
    const prefix = sequenceType === 'SALES' ? 'SALE' : 'PUR';

    const updated = await InvoiceSequenceModel.findOneAndUpdate(
      { businessPublicId, sequenceType, year },
      { $inc: { lastSequenceNumber: 1 } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
        session
      }
    );

    const seqPadded = String(updated.lastSequenceNumber).padStart(6, '0');
    return `${prefix}-${year}-${seqPadded}`;
  }
}
