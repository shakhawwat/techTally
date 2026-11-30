/**
 * Inventory Unit of Measurement System & Exact Conversion Engine
 */

export enum UnitFamily {
  MASS = 'MASS',
  VOLUME = 'VOLUME',
  LENGTH = 'LENGTH',
  COUNT = 'COUNT'
}

export interface UnitDefinition {
  canonicalCode: string;
  family: UnitFamily;
  multiplierToBase: number; // e.g. 1000 for kg -> g
  symbol: string;
  symbolBn: string;
}

const UNIT_MAP: Record<string, UnitDefinition> = {
  // Mass (Base: GRAM)
  KILOGRAM: { canonicalCode: 'KILOGRAM', family: UnitFamily.MASS, multiplierToBase: 1000, symbol: 'kg', symbolBn: 'কেজি' },
  KG: { canonicalCode: 'KILOGRAM', family: UnitFamily.MASS, multiplierToBase: 1000, symbol: 'kg', symbolBn: 'কেজি' },
  GRAM: { canonicalCode: 'GRAM', family: UnitFamily.MASS, multiplierToBase: 1, symbol: 'g', symbolBn: 'গ্রাম' },
  GM: { canonicalCode: 'GRAM', family: UnitFamily.MASS, multiplierToBase: 1, symbol: 'g', symbolBn: 'গ্রাম' },
  G: { canonicalCode: 'GRAM', family: UnitFamily.MASS, multiplierToBase: 1, symbol: 'g', symbolBn: 'গ্রাম' },

  // Volume (Base: MILLILITER)
  LITER: { canonicalCode: 'LITER', family: UnitFamily.VOLUME, multiplierToBase: 1000, symbol: 'L', symbolBn: 'লিটার' },
  LTR: { canonicalCode: 'LITER', family: UnitFamily.VOLUME, multiplierToBase: 1000, symbol: 'L', symbolBn: 'লিটার' },
  L: { canonicalCode: 'LITER', family: UnitFamily.VOLUME, multiplierToBase: 1000, symbol: 'L', symbolBn: 'লিটার' },
  MILLILITER: { canonicalCode: 'MILLILITER', family: UnitFamily.VOLUME, multiplierToBase: 1, symbol: 'ml', symbolBn: 'মিলি' },
  ML: { canonicalCode: 'MILLILITER', family: UnitFamily.VOLUME, multiplierToBase: 1, symbol: 'ml', symbolBn: 'মিলি' },

  // Length (Base: MILLIMETER)
  METER: { canonicalCode: 'METER', family: UnitFamily.LENGTH, multiplierToBase: 1000, symbol: 'm', symbolBn: 'মিটার' },
  MTR: { canonicalCode: 'METER', family: UnitFamily.LENGTH, multiplierToBase: 1000, symbol: 'm', symbolBn: 'মিটার' },
  M: { canonicalCode: 'METER', family: UnitFamily.LENGTH, multiplierToBase: 1000, symbol: 'm', symbolBn: 'মিটার' },
  CENTIMETER: { canonicalCode: 'CENTIMETER', family: UnitFamily.LENGTH, multiplierToBase: 10, symbol: 'cm', symbolBn: 'সেমি' },
  CM: { canonicalCode: 'CENTIMETER', family: UnitFamily.LENGTH, multiplierToBase: 10, symbol: 'cm', symbolBn: 'সেমি' },
  MILLIMETER: { canonicalCode: 'MILLIMETER', family: UnitFamily.LENGTH, multiplierToBase: 1, symbol: 'mm', symbolBn: 'মিমি' },
  MM: { canonicalCode: 'MILLIMETER', family: UnitFamily.LENGTH, multiplierToBase: 1, symbol: 'mm', symbolBn: 'মিমি' },

  // Discrete / Count (Base: PIECE)
  PIECE: { canonicalCode: 'PIECE', family: UnitFamily.COUNT, multiplierToBase: 1, symbol: 'pcs', symbolBn: 'পিস' },
  PCS: { canonicalCode: 'PIECE', family: UnitFamily.COUNT, multiplierToBase: 1, symbol: 'pcs', symbolBn: 'পিস' },
  PC: { canonicalCode: 'PIECE', family: UnitFamily.COUNT, multiplierToBase: 1, symbol: 'pcs', symbolBn: 'পিস' },
  BOX: { canonicalCode: 'BOX', family: UnitFamily.COUNT, multiplierToBase: 0, symbol: 'box', symbolBn: 'বক্স' }, // requires custom conversion factor
  PACKET: { canonicalCode: 'PACKET', family: UnitFamily.COUNT, multiplierToBase: 0, symbol: 'pkt', symbolBn: 'প্যাকেট' }, // requires custom conversion factor
  PKT: { canonicalCode: 'PACKET', family: UnitFamily.COUNT, multiplierToBase: 0, symbol: 'pkt', symbolBn: 'প্যাকেট' }
};

export class UnitError extends Error {
  public readonly code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = 'UnitError';
    this.code = code;
  }
}

export class UnitEngine {
  public static normalizeUnitCode(rawUnit: string): string {
    const trimmed = rawUnit.trim().toUpperCase();
    const found = UNIT_MAP[trimmed];
    if (found) {
      return found.canonicalCode;
    }
    return trimmed;
  }

  public static getUnitDefinition(unit: string): UnitDefinition | null {
    const normalized = unit.trim().toUpperCase();
    return UNIT_MAP[normalized] || null;
  }

  public static assertCompatibleUnits(fromUnit: string, toUnit: string): void {
    const defFrom = UnitEngine.getUnitDefinition(fromUnit);
    const defTo = UnitEngine.getUnitDefinition(toUnit);

    if (!defFrom || !defTo) {
      if (UnitEngine.normalizeUnitCode(fromUnit) === UnitEngine.normalizeUnitCode(toUnit)) {
        return;
      }
      throw new UnitError(
        `Cannot convert between unrecognized unit '${fromUnit}' and '${toUnit}'.`,
        'UNKNOWN_UNIT_CONVERSION'
      );
    }

    if (defFrom.family !== defTo.family) {
      throw new UnitError(
        `Incompatible units: cannot convert between ${defFrom.family} (${fromUnit}) and ${defTo.family} (${toUnit}).`,
        'INCOMPATIBLE_UNITS'
      );
    }
  }

  /**
   * Converts a quantity from one unit to another within the same family,
   * or using an explicit package conversion factor for BOX / PACKET.
   */
  public static convertQuantity(
    quantity: number,
    fromUnit: string,
    toUnit: string,
    configuredBoxOrPacketSize?: number
  ): number {
    if (quantity < 0) {
      throw new UnitError('Quantity cannot be negative.', 'INVALID_QUANTITY');
    }

    const normFrom = UnitEngine.normalizeUnitCode(fromUnit);
    const normTo = UnitEngine.normalizeUnitCode(toUnit);

    if (normFrom === normTo) {
      return quantity;
    }

    const defFrom = UnitEngine.getUnitDefinition(fromUnit);
    const defTo = UnitEngine.getUnitDefinition(toUnit);

    if (!defFrom || !defTo) {
      throw new UnitError(
        `Unsupported conversion from '${fromUnit}' to '${toUnit}'.`,
        'UNSUPPORTED_UNIT_CONVERSION'
      );
    }

    if (defFrom.family !== defTo.family) {
      throw new UnitError(
        `Incompatible unit conversion from ${defFrom.family} (${fromUnit}) to ${defTo.family} (${toUnit}).`,
        'INCOMPATIBLE_UNITS'
      );
    }

    // Handle package units (BOX, PACKET)
    if (defFrom.multiplierToBase === 0 || defTo.multiplierToBase === 0) {
      if (!configuredBoxOrPacketSize || configuredBoxOrPacketSize <= 0) {
        throw new UnitError(
          `Cannot convert packages or boxes (${fromUnit} -> ${toUnit}) without a configured conversion factor.`,
          'UNCONFIGURED_UNIT_CONVERSION'
        );
      }

      if (defFrom.multiplierToBase === 0 && defTo.multiplierToBase === 1) {
        // e.g. BOX -> PIECE
        return Math.round(quantity * configuredBoxOrPacketSize * 1000) / 1000;
      }

      if (defFrom.multiplierToBase === 1 && defTo.multiplierToBase === 0) {
        // e.g. PIECE -> BOX
        return Math.round((quantity / configuredBoxOrPacketSize) * 1000) / 1000;
      }

      throw new UnitError(
        `Unsupported package conversion between '${fromUnit}' and '${toUnit}'.`,
        'UNSUPPORTED_PACKAGE_CONVERSION'
      );
    }

    // Standard metric / base conversions (KG <-> GRAM, LITER <-> ML, METER <-> MM)
    const baseQuantity = quantity * defFrom.multiplierToBase;
    const targetQuantity = baseQuantity / defTo.multiplierToBase;

    // Return clean rounded to 3 decimal places to prevent JavaScript floating point inaccuracies
    return Math.round(targetQuantity * 1000) / 1000;
  }

  /**
   * Validates that quantity is a strictly positive finite number with max 3 decimal places.
   */
  public static assertValidQuantity(quantity: number, fieldName = 'quantity'): void {
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) {
      throw new UnitError(`${fieldName} must be a strictly positive number.`, 'INVALID_QUANTITY');
    }

    // Maximum 3 decimal places allowed (e.g. 0.001 kg = 1 gram)
    const rounded = Math.round(quantity * 1000) / 1000;
    if (Math.abs(quantity - rounded) > 0.0001) {
      throw new UnitError(
        `${fieldName} cannot exceed 3 decimal places of precision.`,
        'EXCESSIVE_QUANTITY_PRECISION'
      );
    }
  }
}
