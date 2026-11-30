import argon2 from 'argon2';

/**
 * Validates password complexity:
 * - Minimum 8 characters
 * - Maximum 128 characters (prevents DoS on password hashing)
 * - Must include at least 1 letter and 1 number or special character
 */
export function validatePasswordStrength(password: string): { isValid: boolean; reason?: string } {
  if (typeof password !== 'string') {
    return { isValid: false, reason: 'Password must be a string' };
  }
  if (password.length < 8) {
    return { isValid: false, reason: 'Password must be at least 8 characters long' };
  }
  if (password.length > 128) {
    return { isValid: false, reason: 'Password cannot exceed 128 characters' };
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigitOrSpecial = /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);

  if (!hasLetter || !hasDigitOrSpecial) {
    return {
      isValid: false,
      reason: 'Password must contain at least one letter and one number or special character'
    };
  }

  return { isValid: true };
}

/**
 * Hashes password using Argon2id with OWASP-recommended parameters.
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456, // 19 MiB
    timeCost: 2,       // 2 iterations
    parallelism: 1
  });
}

/**
 * Verifies a plain-text candidate password against an Argon2id hash.
 */
export async function verifyPassword(hash: string, candidate: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, candidate);
  } catch {
    return false;
  }
}
