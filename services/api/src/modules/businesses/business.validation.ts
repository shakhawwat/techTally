import { z } from 'zod';

export const createBusinessSchema = z.object({
  name: z
    .string({ required_error: 'Business name is required' })
    .trim()
    .min(2, 'Business name must be at least 2 characters')
    .max(150, 'Business name cannot exceed 150 characters'),
  businessType: z
    .string({ required_error: 'Business type is required' })
    .trim()
    .min(2, 'Business type must be at least 2 characters')
    .max(100, 'Business type cannot exceed 100 characters'),
  category: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(255).optional(),
  currency: z.string().trim().max(10).optional().default('BDT'),
  timezone: z.string().trim().max(50).optional().default('Asia/Dhaka'),
  preferredLanguage: z.enum(['bn', 'en']).optional().default('bn')
});

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  category: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(255).optional(),
  preferredLanguage: z.enum(['bn', 'en']).optional()
});
