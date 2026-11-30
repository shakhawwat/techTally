import { z } from 'zod';
import { ContactType } from '@techytally/contracts';

export const createContactSchema = z.object({
  contactType: z.nativeEnum(ContactType, {
    errorMap: () => ({ message: 'contactType must be CUSTOMER, SUPPLIER, or BOTH' })
  }),
  displayName: z
    .string()
    .trim()
    .min(1, 'displayName must be at least 1 character')
    .max(150, 'displayName must not exceed 150 characters')
    .optional(),
  name: z
    .string()
    .trim()
    .min(1, 'name must be at least 1 character')
    .max(150, 'name must not exceed 150 characters')
    .optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email().optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  creditLimitMinor: z.number().int().nonnegative().optional().nullable()
}).refine((data) => data.displayName || data.name, {
  message: 'displayName or name is required',
  path: ['displayName']
});

export const updateContactSchema = z.object({
  displayName: z.string().trim().min(1).max(150).optional(),
  name: z.string().trim().min(1).max(150).optional(),
  contactType: z.nativeEnum(ContactType).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email().optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  creditLimitMinor: z.number().int().nonnegative().optional().nullable()
});

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
