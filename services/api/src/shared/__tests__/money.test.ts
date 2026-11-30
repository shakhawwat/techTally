import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Money, MoneyError, MAX_SAFE_MINOR_AMOUNT } from '../money';

describe('Financial Money Utilities (Integer Minor Currency Units)', () => {
  it('validates safe integer minor units successfully', () => {
    assert.strictEqual(Money.isValidMinorUnit(0), true);
    assert.strictEqual(Money.isValidMinorUnit(10000), true); // ৳100.00
    assert.strictEqual(Money.isValidMinorUnit(25050), true); // ৳250.50
    assert.strictEqual(Money.isValidMinorUnit(MAX_SAFE_MINOR_AMOUNT), true);
  });

  it('rejects invalid, floating point, negative, or overflow amounts', () => {
    assert.strictEqual(Money.isValidMinorUnit(-1), false);
    assert.strictEqual(Money.isValidMinorUnit(100.5), false); // Fractional poisha
    assert.strictEqual(Money.isValidMinorUnit(NaN), false);
    assert.strictEqual(Money.isValidMinorUnit(Infinity), false);
    assert.strictEqual(Money.isValidMinorUnit(-Infinity), false);
    assert.strictEqual(Money.isValidMinorUnit('10000' as any), false);
    assert.strictEqual(Money.isValidMinorUnit(MAX_SAFE_MINOR_AMOUNT + 1), false);
  });

  it('assertValidMinorUnit throws MoneyError on invalid input', () => {
    assert.throws(() => Money.assertValidMinorUnit(-50), MoneyError);
    assert.throws(() => Money.assertValidMinorUnit(10.25), MoneyError);
    assert.throws(() => Money.assertValidMinorUnit(NaN), MoneyError);
    assert.throws(() => Money.assertValidMinorUnit('abc' as any), MoneyError);
  });

  it('parses valid decimal strings to exact minor poisha units', () => {
    assert.strictEqual(Money.parseDecimalToMinor('0'), 0);
    assert.strictEqual(Money.parseDecimalToMinor('0.00'), 0);
    assert.strictEqual(Money.parseDecimalToMinor('100'), 10000);
    assert.strictEqual(Money.parseDecimalToMinor('100.5'), 10050);
    assert.strictEqual(Money.parseDecimalToMinor('100.50'), 10050);
    assert.strictEqual(Money.parseDecimalToMinor('250.05'), 25005);
    assert.strictEqual(Money.parseDecimalToMinor('1000.00'), 100000);
  });

  it('rejects invalid decimal strings, excessive precision, or negative strings', () => {
    assert.throws(() => Money.parseDecimalToMinor('100.555'), MoneyError); // 3 decimals
    assert.throws(() => Money.parseDecimalToMinor('-100.00'), MoneyError);
    assert.throws(() => Money.parseDecimalToMinor('1,000.00'), MoneyError); // unstripped comma
    assert.throws(() => Money.parseDecimalToMinor('abc'), MoneyError);
  });

  it('formats minor integer units to clean 2-decimal string format', () => {
    assert.strictEqual(Money.formatMinorToDecimal(0), '0.00');
    assert.strictEqual(Money.formatMinorToDecimal(5), '0.05');
    assert.strictEqual(Money.formatMinorToDecimal(50), '0.50');
    assert.strictEqual(Money.formatMinorToDecimal(10000), '100.00');
    assert.strictEqual(Money.formatMinorToDecimal(25050), '250.50');
    assert.strictEqual(Money.formatMinorToDecimal(-5000), '-50.00');
  });

  it('adds and subtracts without floating point imprecision', () => {
    // In standard JS: 0.1 + 0.2 = 0.30000000000000004
    // In techyTally integer poisha:
    const a = Money.parseDecimalToMinor('0.10'); // 10 poisha
    const b = Money.parseDecimalToMinor('0.20'); // 20 poisha
    const sum = Money.add(a, b);
    assert.strictEqual(sum, 30);
    assert.strictEqual(Money.formatMinorToDecimal(sum), '0.30');

    const diff = Money.subtract(sum, a);
    assert.strictEqual(diff, 20);
    assert.strictEqual(Money.formatMinorToDecimal(diff), '0.20');
  });
});
