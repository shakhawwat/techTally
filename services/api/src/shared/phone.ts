/**
 * Phone Number Normalization Utility (Bangladesh-aware)
 *
 * Examples:
 * "01712345678" -> "+8801712345678"
 * "8801712345678" -> "+8801712345678"
 * "+8801712345678" -> "+8801712345678"
 * "01712-345678" -> "+8801712345678"
 * "  ০১৭১২৩৪৫৬৭৮ " -> converts Bengali numerals to Arabic -> "+8801712345678"
 */

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9'
};

export function normalizePhoneNumber(rawPhone?: string | null): string | null {
  if (!rawPhone || typeof rawPhone !== 'string') return null;

  // Convert Bengali numerals to Western ASCII digits
  let cleaned = rawPhone.trim().replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] || ch);

  // Strip spaces, dashes, parentheses
  cleaned = cleaned.replace(/[\s\-()]/g, '');

  if (!cleaned) return null;

  // Standard Bangladesh mobile pattern (013, 014, 015, 016, 017, 018, 019)
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return `+88${cleaned}`;
  }

  // Already prefixed with 8801...
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // Already prefixed with +8801...
  if (/^\+8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }

  // International format with plus
  if (/^\+\d{7,15}$/.test(cleaned)) {
    return cleaned;
  }

  // Fallback: return cleaned digits if reasonable length (6-15 chars)
  if (/^\d{6,15}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  return cleaned;
}

export function normalizeBangladeshiPhone(rawPhone?: string | null): string {
  return normalizePhoneNumber(rawPhone) || '';
}

