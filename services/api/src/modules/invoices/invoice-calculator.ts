import { Money, MoneyError } from '../../shared/money';

export interface LineItemCalculationInput {
  productPublicId?: string | null;
  productName: string;
  sku?: string | null;
  quantity: number;
  unit?: string;
  unitPriceMinor: number;
  lineDiscountMinor?: number;
}

export interface CalculatedLineItem {
  productPublicId?: string | null;
  productName: string;
  sku?: string | null;
  quantity: number;
  unit: string;
  unitPriceMinor: number;
  lineDiscountMinor: number;
  lineTaxMinor: number;
  lineTotalMinor: number;
}

export interface InvoiceCalculationResult {
  lineItems: CalculatedLineItem[];
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export class InvoiceCalculator {
  /**
   * Computes line item totals, subtotal, and grand total using integer minor poisha math.
   * Floating-point calculations are strictly forbidden.
   */
  public static calculateTotals(
    rawLineItems: LineItemCalculationInput[],
    invoiceLevelDiscountMinor: number = 0
  ): InvoiceCalculationResult {
    if (!rawLineItems || rawLineItems.length === 0) {
      throw new MoneyError('EMPTY_LINE_ITEMS', 'Invoice must have at least one line item.');
    }

    Money.assertValidMinorUnit(invoiceLevelDiscountMinor, 'invoiceLevelDiscountMinor');

    let subtotalMinor = 0;
    let totalLineDiscountsMinor = 0;

    const calculatedLines: CalculatedLineItem[] = [];

    for (const item of rawLineItems) {
      if (typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity <= 0) {
        throw new MoneyError('INVALID_QUANTITY', `Invalid quantity '${item.quantity}' for line '${item.productName}'.`);
      }

      // Max 3 decimal places allowed for quantity
      const roundedQty = Math.round(item.quantity * 1000) / 1000;
      if (Math.abs(item.quantity - roundedQty) > 0.00001) {
        throw new MoneyError('EXCESSIVE_QUANTITY_PRECISION', 'Quantity precision cannot exceed 3 decimal places.');
      }

      Money.assertValidMinorUnit(item.unitPriceMinor, `unitPriceMinor for ${item.productName}`);

      const lineDiscount = item.lineDiscountMinor || 0;
      Money.assertValidMinorUnit(lineDiscount, `lineDiscountMinor for ${item.productName}`);

      // Gross line total in minor units: Math.round(quantity * unitPriceMinor)
      const grossLineMinor = Math.round(roundedQty * item.unitPriceMinor);
      if (lineDiscount > grossLineMinor) {
        throw new MoneyError(
          'DISCOUNT_EXCEEDS_PRICE',
          `Line discount (${lineDiscount}) exceeds gross line total (${grossLineMinor}) for '${item.productName}'.`
        );
      }

      const netLineTotalMinor = grossLineMinor - lineDiscount;

      subtotalMinor += grossLineMinor;
      totalLineDiscountsMinor += lineDiscount;

      calculatedLines.push({
        productPublicId: item.productPublicId || null,
        productName: item.productName.trim(),
        sku: item.sku || null,
        quantity: roundedQty,
        unit: item.unit || 'PIECE',
        unitPriceMinor: item.unitPriceMinor,
        lineDiscountMinor: lineDiscount,
        lineTaxMinor: 0, // Tax is 0 unless verified legal rules exist
        lineTotalMinor: netLineTotalMinor
      });
    }

    const totalDiscountMinor = totalLineDiscountsMinor + invoiceLevelDiscountMinor;
    if (totalDiscountMinor > subtotalMinor) {
      throw new MoneyError(
        'TOTAL_DISCOUNT_EXCEEDS_SUBTOTAL',
        `Total discount (${totalDiscountMinor}) cannot exceed subtotal (${subtotalMinor}).`
      );
    }

    const totalMinor = subtotalMinor - totalDiscountMinor;

    return {
      lineItems: calculatedLines,
      subtotalMinor,
      discountMinor: totalDiscountMinor,
      taxMinor: 0,
      totalMinor
    };
  }
}
