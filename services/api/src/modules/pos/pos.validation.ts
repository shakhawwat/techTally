import { z } from 'zod';
import { POSCheckoutType } from '@techytally/contracts';

export const CreateTerminalSchema = z.object({
  terminalName: z.string().trim().min(1, 'Terminal name is required').max(100),
  locationPublicId: z.string().trim().nullable().optional()
});

export const OpenSessionSchema = z.object({
  terminalPublicId: z.string().trim().min(1, 'terminalPublicId is required'),
  openingNote: z.string().trim().max(500).nullable().optional(),
  cashboxSessionPublicId: z.string().trim().nullable().optional()
});

export const CloseSessionSchema = z.object({
  closingNote: z.string().trim().max(500).nullable().optional()
});

export const CartLineItemSchema = z.object({
  productPublicId: z.string().trim().nullable().optional(),
  productName: z.string().trim().optional(),
  sku: z.string().trim().nullable().optional(),
  quantity: z.number().positive('Quantity must be greater than zero'),
  unit: z.string().trim().optional(),
  unitPriceMinor: z.number().int().min(0, 'unitPriceMinor must be non-negative').optional(),
  lineDiscountMinor: z.number().int().min(0, 'lineDiscountMinor must be non-negative').optional()
});

export const CalculateCartSchema = z.object({
  lineItems: z.array(CartLineItemSchema).min(1, 'Cart must have at least one item'),
  discountMinor: z.number().int().min(0).optional(),
  customerPublicId: z.string().trim().nullable().optional(),
  paymentType: z.nativeEnum(POSCheckoutType).optional(),
  amountTenderedMinor: z.number().int().min(0).optional()
});

export const CheckoutSchema = z.object({
  terminalPublicId: z.string().trim().nullable().optional(),
  sessionPublicId: z.string().trim().nullable().optional(),
  customerPublicId: z.string().trim().nullable().optional(),
  checkoutType: z.nativeEnum(POSCheckoutType),
  lineItems: z.array(CartLineItemSchema).min(1, 'Checkout requires at least one line item'),
  discountMinor: z.number().int().min(0).optional(),
  amountTenderedMinor: z.number().int().min(0).optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  transactionDate: z.string().datetime().optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/).optional()),
  paymentMethod: z.string().trim().optional()
});
