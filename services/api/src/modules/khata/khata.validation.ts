import { z } from 'zod';

export const creditSaleSchema = z.object({
  contactId: z.string({ required_error: 'contactId is required' }).startsWith('cnt_'),
  amountMinor: z.number().int().positive('Amount must be a positive integer in minor units (poisha)'),
  description: z.string().trim().max(500).optional().default('Credit Sale'),
  transactionDate: z.string().optional(),
  date: z.string().optional(),
  sourceReference: z.string().trim().max(120).optional(),
  reference: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().max(128).optional()
}).transform((data) => ({
  ...data,
  transactionDate: data.transactionDate || data.date,
  sourceReference: data.sourceReference || data.reference,
}));

export const customerCollectionSchema = z.object({
  contactId: z.string({ required_error: 'contactId is required' }).startsWith('cnt_'),
  amountMinor: z.number().int().positive('Amount must be a positive integer in minor units (poisha)'),
  description: z.string().trim().max(500).optional().default('Customer Payment'),
  paymentMethod: z.enum(['CASH', 'BANK']).default('CASH'),
  transactionDate: z.string().optional(),
  date: z.string().optional(),
  sourceReference: z.string().trim().max(120).optional(),
  reference: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().max(128).optional()
}).transform((data) => ({
  ...data,
  transactionDate: data.transactionDate || data.date,
  sourceReference: data.sourceReference || data.reference,
}));

export const creditPurchaseSchema = z.object({
  contactId: z.string({ required_error: 'contactId is required' }).startsWith('cnt_'),
  amountMinor: z.number().int().positive('Amount must be a positive integer in minor units (poisha)'),
  description: z.string().trim().max(500).optional().default('Credit Purchase'),
  transactionDate: z.string().optional(),
  date: z.string().optional(),
  sourceReference: z.string().trim().max(120).optional(),
  reference: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().max(128).optional()
}).transform((data) => ({
  ...data,
  transactionDate: data.transactionDate || data.date,
  sourceReference: data.sourceReference || data.reference,
}));

export const supplierPaymentSchema = z.object({
  contactId: z.string({ required_error: 'contactId is required' }).startsWith('cnt_'),
  amountMinor: z.number().int().positive('Amount must be a positive integer in minor units (poisha)'),
  description: z.string().trim().max(500).optional().default('Supplier Payment'),
  paymentMethod: z.enum(['CASH', 'BANK']).default('CASH'),
  transactionDate: z.string().optional(),
  date: z.string().optional(),
  sourceReference: z.string().trim().max(120).optional(),
  reference: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().max(128).optional()
}).transform((data) => ({
  ...data,
  transactionDate: data.transactionDate || data.date,
  sourceReference: data.sourceReference || data.reference,
}));

export const openingBalanceSchema = z.object({
  contactId: z.string({ required_error: 'contactId is required' }).startsWith('cnt_'),
  balanceType: z.enum(['RECEIVABLE', 'PAYABLE'], {
    errorMap: () => ({ message: 'balanceType must be RECEIVABLE or PAYABLE' })
  }),
  amountMinor: z.number().int().positive('Amount must be a positive integer in minor units (poisha)'),
  description: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(500).optional(),
  transactionDate: z.string().optional(),
  date: z.string().optional(),
  idempotencyKey: z.string().max(128).optional()
}).transform((data) => ({
  ...data,
  description: data.description || data.notes || 'Opening Balance',
  transactionDate: data.transactionDate || data.date,
}));

export const reverseKhataSchema = z.object({
  transactionId: z.string({ required_error: 'transactionId is required' }).startsWith('kht_'),
  reversalReason: z.string().trim().min(3, 'reversalReason must be at least 3 characters').max(500).optional(),
  reason: z.string().trim().min(3).max(500).optional(),
  idempotencyKey: z.string().max(128).optional()
}).transform((data) => ({
  ...data,
  reversalReason: (data.reversalReason || data.reason || 'Transaction Reversal').trim()
}));

export type CreditSaleInput = z.input<typeof creditSaleSchema>;
export type CustomerCollectionInput = z.input<typeof customerCollectionSchema>;
export type CreditPurchaseInput = z.input<typeof creditPurchaseSchema>;
export type SupplierPaymentInput = z.input<typeof supplierPaymentSchema>;
export type OpeningBalanceInput = z.input<typeof openingBalanceSchema>;
export type ReverseKhataInput = z.input<typeof reverseKhataSchema>;
