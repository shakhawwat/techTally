/**
 * @techytally/config
 * Shared configuration constants and environment presets.
 */

export const BRAND_CONFIG = {
  name: 'techyTally',
  tagline: 'Simple Accounting. Smarter Business.',
  primaryColor: '#16C2FF',
  supportedLocales: ['en', 'bn'] as const,
  defaultCurrency: 'BDT'
} as const;

export const API_CONSTANTS = {
  DEFAULT_PORT: 4000,
  API_PREFIX: '/api/v1',
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100
} as const;
