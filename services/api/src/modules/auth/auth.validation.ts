import { z } from 'zod';
import { validatePasswordStrength } from '../../shared/password';

export const registerSchema = z.object({
  fullName: z
    .string({ required_error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address')
    .max(255, 'Email cannot exceed 255 characters'),
  password: z
    .string({ required_error: 'Password is required' })
    .superRefine((val, ctx) => {
      const result = validatePasswordStrength(val);
      if (!result.isValid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: result.reason || 'Password does not meet security requirements'
        });
      }
    }),
  preferredLanguage: z.enum(['bn', 'en']).optional().default('bn')
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required')
    .max(128, 'Password cannot exceed 128 characters')
});

export const refreshSchema = z.object({
  refreshToken: z.string().optional()
});
