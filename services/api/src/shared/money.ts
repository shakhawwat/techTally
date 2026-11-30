/**
 * Financial Money Utilities — Strict Integer Minor Currency Units
 *
 * For Bangladesh (BDT):
 * 1 BDT = 100 poisha (minor units).
 * Examples:
 * ৳100.00 = 10000 minor units
 * ৳250.50 = 25050 minor units
 * ৳1,000.00 = 100000 minor units
 *
 * Invariants:
 * 1. Financial amounts must strictly be safe integers representing minor units.
 * 2. Floating point calculations are rejected; fractional minor units are prohibited.
 * 3. NaN, Infinity, negative zero, or unsafe integers (> Number.MAX_SAFE_INTEGER) are rejected.
 * 4. Maximum supported transaction amount: ৳1,000,000,000.00 (100 billion poisha).
 */

export class MoneyError extends Error {
  constructor(message: string, public readonly code: string = 'INVALID_MONEY_AMOUNT') {
    super(`[${code}] ${message}`);
    this.name = 'MoneyError';
  }
}

export const MAX_SAFE_MINOR_AMOUNT = 100_000_000_000; // ৳1 Billion in poisha
export const MIN_MINOR_AMOUNT = 0; // For debit/credit line amounts

export class Money {
  /**
   * Validates whether an amount is a safe, non-negative integer minor unit.
   */
  public static isValidMinorUnit(amount: unknown): amount is number {
    if (typeof amount !== 'number') return false;
    if (!Number.isFinite(amount)) return false;
    if (!Number.isSafeInteger(amount)) return false;
    if (amount < MIN_MINOR_AMOUNT) return false;
    if (amount > MAX_SAFE_MINOR_AMOUNT) return false;
    return true;
  }

  /**
   * Asserts validity of minor unit amount or throws MoneyError.
   */
  public static assertValidMinorUnit(amount: unknown, fieldName = 'Amount'): number {
    if (typeof amount !== 'number') {
      throw new MoneyError(`${fieldName} must be a numeric integer minor unit. Received: ${typeof amount}`);
    }
    if (Number.isNaN(amount) || !Number.isFinite(amount)) {
      throw new MoneyError(`${fieldName} must be a finite number. Received NaN or Infinity.`);
    }
    if (!Number.isSafeInteger(amount)) {
      throw new MoneyError(`${fieldName} must be an integer minor unit (no floating point decimals).`);
    }
    if (amount < 0) {
      throw new MoneyError(`${fieldName} cannot be negative. Received: ${amount}`);
    }
    if (amount > MAX_SAFE_MINOR_AMOUNT) {
      throw new MoneyError(`${fieldName} exceeds maximum supported financial limit (${MAX_SAFE_MINOR_AMOUNT}).`);
    }
    return amount;
  }

  /**
   * Safely adds two integer minor unit amounts with overflow prevention.
   */
  public static add(a: number, b: number): number {
    Money.assertValidMinorUnit(a, 'Addend A');
    Money.assertValidMinorUnit(b, 'Addend B');
    const sum = a + b;
    if (!Number.isSafeInteger(sum) || sum > MAX_SAFE_MINOR_AMOUNT * 2) {
      throw new MoneyError('Financial arithmetic overflow during addition.');
    }
    return sum;
  }

  /**
   * Safely subtracts minor units, returning result (which can be negative for net balance).
   */
  public static subtract(a: number, b: number): number {
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
      throw new MoneyError('Subtraction operands must be safe integers.');
    }
    const diff = a - b;
    if (!Number.isSafeInteger(diff)) {
      throw new MoneyError('Financial arithmetic overflow during subtraction.');
    }
    return diff;
  }

  /**
   * Parses a major unit string (e.g. "100.50", "250", "1000.00") into exact minor integer poisha.
   * Rejects invalid string representations and excess decimal precision (more than 2 places).
   */
  public static parseDecimalToMinor(decimalStr: string): number {
    if (typeof decimalStr !== 'string') {
      throw new MoneyError('Decimal amount must be provided as a string.');
    }
    const trimmed = decimalStr.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      throw new MoneyError(
        `Invalid decimal amount format: "${trimmed}". Must be non-negative with at most 2 decimal digits.`
      );
    }

    const parts = trimmed.split('.');
    const firstPart = parts[0];
    if (firstPart === undefined) {
      throw new MoneyError('Invalid decimal amount format.');
    }
    const majorPart = parseInt(firstPart, 10);
    const secondPart = parts.length > 1 ? parts[1] : undefined;
    const minorPart = secondPart !== undefined ? secondPart.padEnd(2, '0') : '00';

    if (!Number.isSafeInteger(majorPart)) {
      throw new MoneyError('Major unit part exceeds safe integer limits.');
    }

    const totalMinor = majorPart * 100 + parseInt(minorPart, 10);
    return Money.assertValidMinorUnit(totalMinor);
  }

  /**
   * Formats integer minor units into standard 2-decimal string representation (e.g. 10050 -> "100.50").
   */
  public static formatMinorToDecimal(minorAmount: number): string {
    if (!Number.isSafeInteger(minorAmount)) {
      throw new MoneyError('Cannot format non-integer minor unit.');
    }
    const isNegative = minorAmount < 0;
    const abs = Math.abs(minorAmount);
    const major = Math.floor(abs / 100);
    const minor = (abs % 100).toString().padStart(2, '0');
    return `${isNegative ? '-' : ''}${major}.${minor}`;
  }

  /**
   * Formats integer minor units with currency symbol for display (e.g. 10050 -> "৳100.50").
   */
  public static formatCurrency(minorAmount: number, symbol = '৳'): string {
    return `${symbol}${Money.formatMinorToDecimal(minorAmount)}`;
  }
}
