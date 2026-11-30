import { z } from 'zod';

export const openSessionSchema = z.object({
  drawerId: z.string().trim().max(100).optional().default('MAIN'),
  openingCountedPoisha: z
    .number({ required_error: 'openingCountedPoisha is required' })
    .int('Opening count must be an integer')
    .min(0, 'Opening count cannot be negative'),
  openingNotes: z.string().trim().max(500).optional()
});

export const closeSessionSchema = z.object({
  closingCountedPoisha: z
    .number({ required_error: 'closingCountedPoisha is required' })
    .int('Closing count must be an integer')
    .min(0, 'Closing count cannot be negative'),
  closingNotes: z.string().trim().max(500).optional(),
  reconciliationNotes: z.string().trim().max(500).optional()
});

export const cashIncomeSchema = z.object({
  amountPoisha: z
    .number({ required_error: 'amountPoisha is required' })
    .int('Amount must be an integer')
    .positive('Amount must be greater than zero'),
  description: z.string().trim().min(1, 'Description is required').max(500),
  transactionDate: z.string().optional(),
  receiptNumber: z.string().trim().max(100).optional(),
  payerName: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(128).optional()
});

export const cashExpenseSchema = z.object({
  amountPoisha: z
    .number({ required_error: 'amountPoisha is required' })
    .int('Amount must be an integer')
    .positive('Amount must be greater than zero'),
  description: z.string().trim().min(1, 'Description is required').max(500),
  categoryCode: z.string().trim().max(100).optional(),
  categoryPublicId: z.string().trim().max(100).optional(),
  transactionDate: z.string().optional(),
  receiptNumber: z.string().trim().max(100).optional(),
  payeeName: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(128).optional()
});

export const ownerCapitalSchema = z.object({
  amountPoisha: z
    .number({ required_error: 'amountPoisha is required' })
    .int('Amount must be an integer')
    .positive('Amount must be greater than zero'),
  description: z.string().trim().min(1, 'Description is required').max(500),
  transactionDate: z.string().optional(),
  referenceNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(128).optional()
});

export const cashTransferSchema = z.object({
  direction: z.enum(['BANK_TO_CASH', 'CASH_TO_BANK'], {
    required_error: 'direction must be BANK_TO_CASH or CASH_TO_BANK'
  }),
  amountPoisha: z
    .number({ required_error: 'amountPoisha is required' })
    .int('Amount must be an integer')
    .positive('Amount must be greater than zero'),
  description: z.string().trim().min(1, 'Description is required').max(500),
  transactionDate: z.string().optional(),
  referenceNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(128).optional()
});

export const reverseVoucherSchema = z.object({
  voucherPublicId: z.string({ required_error: 'voucherPublicId is required' }).refine(
    (val) => val.startsWith('csh_') || val.startsWith('vch_'),
    { message: 'voucherPublicId must start with csh_ or vch_' }
  ),
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
  idempotencyKey: z.string().trim().max(128).optional()
});

export type OpenSessionInput = z.infer<typeof openSessionSchema>;
export type CloseSessionInput = z.infer<typeof closeSessionSchema>;
export type CashIncomeInput = z.infer<typeof cashIncomeSchema>;
export type CashExpenseInput = z.infer<typeof cashExpenseSchema>;
export type OwnerCapitalInput = z.infer<typeof ownerCapitalSchema>;
export type CashTransferInput = z.infer<typeof cashTransferSchema>;
export type ReverseVoucherInput = z.infer<typeof reverseVoucherSchema>;
