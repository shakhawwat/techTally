/**
 * @techytally/contracts - Inventory & Stock Management Domain Types & Contracts
 */

import { MinorUnitAmount } from './index';

export enum ProductType {
  PHYSICAL = 'PHYSICAL',
  SERVICE = 'SERVICE',
  NON_STOCK = 'NON_STOCK'
}

export enum ProductStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ARCHIVED = 'ARCHIVED'
}

export enum UnitOfMeasurement {
  PIECE = 'PIECE',
  BOX = 'BOX',
  PACKET = 'PACKET',
  KILOGRAM = 'KILOGRAM',
  GRAM = 'GRAM',
  LITER = 'LITER',
  MILLILITER = 'MILLILITER',
  METER = 'METER'
}

export enum StockMovementType {
  OPENING_STOCK = 'OPENING_STOCK',
  STOCK_RECEIPT = 'STOCK_RECEIPT',
  STOCK_ISSUE = 'STOCK_ISSUE',
  STOCK_ADJUSTMENT_IN = 'STOCK_ADJUSTMENT_IN',
  STOCK_ADJUSTMENT_OUT = 'STOCK_ADJUSTMENT_OUT',
  REVERSAL = 'REVERSAL',
  PURCHASE_RECEIPT = 'PURCHASE_RECEIPT',
  SALE_ISSUE = 'SALE_ISSUE',
  PURCHASE_RETURN = 'PURCHASE_RETURN',
  SALES_RETURN = 'SALES_RETURN',
  LOCATION_TRANSFER = 'LOCATION_TRANSFER'
}

export enum StockMovementStatus {
  POSTED = 'POSTED',
  REVERSED = 'REVERSED'
}

export enum StockAdjustmentReason {
  COUNT_SURPLUS = 'COUNT_SURPLUS',
  DAMAGED = 'DAMAGED',
  LOST = 'LOST',
  COUNT_SHORTAGE = 'COUNT_SHORTAGE',
  EXPIRED = 'EXPIRED',
  INTERNAL_USE = 'INTERNAL_USE',
  OTHER = 'OTHER'
}

export interface ProductCategoryPublic {
  id: string; // cat_...
  businessId: string;
  name: string;
  description?: string | null;
  parentCategoryId?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface ProductPublic {
  id: string; // prd_...
  businessId: string;
  name: string;
  nameBn?: string | null;
  description?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  brand?: string | null;
  sku: string;
  barcode?: string | null;
  productType: ProductType;
  unit: UnitOfMeasurement | string;
  purchasePriceMinor: MinorUnitAmount;
  sellingPriceMinor: MinorUnitAmount;
  trackInventory: boolean;
  lowStockThreshold: number;
  status: ProductStatus;
  createdBy: string;
  currentStockQuantity?: number;
  stockValuationMinor?: MinorUnitAmount;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface StockLocationPublic {
  id: string; // loc_...
  businessId: string;
  name: string;
  code: string;
  isDefault: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface StockMovementPublic {
  id: string; // smv_...
  businessId: string;
  productPublicId: string;
  productName?: string;
  productSku?: string;
  locationPublicId: string;
  locationName?: string;
  movementType: StockMovementType;
  quantityIn: number;
  quantityOut: number;
  unit: string;
  unitCostMinor: MinorUnitAmount;
  totalCostMinor: MinorUnitAmount;
  transactionDate: string;
  sourceReference: string;
  journalPublicId?: string | null;
  status: StockMovementStatus;
  reversalOfMovementPublicId?: string | null;
  reversedByMovementPublicId?: string | null;
  reason?: string | null;
  notes?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface StockItemPublic {
  productPublicId: string;
  productName: string;
  productSku: string;
  categoryName?: string | null;
  locationPublicId: string;
  locationName: string;
  currentQuantity: number;
  unit: string;
  averageCostMinor: MinorUnitAmount;
  totalValueMinor: MinorUnitAmount;
  lowStockThreshold: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
  lastMovementDate?: string | null;
}

export interface InventorySummaryPublic {
  totalProducts: number;
  activeProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalStockValueMinor: MinorUnitAmount;
  ledgerInventoryAssetMinor: MinorUnitAmount;
  isReconciled: boolean;
}

export interface CreateProductInput {
  name: string;
  nameBn?: string;
  description?: string;
  categoryId?: string;
  brand?: string;
  sku: string;
  barcode?: string;
  productType?: ProductType;
  unit: UnitOfMeasurement | string;
  purchasePriceMinor?: MinorUnitAmount;
  sellingPriceMinor?: MinorUnitAmount;
  trackInventory?: boolean;
  lowStockThreshold?: number;
}

export interface UpdateProductInput {
  name?: string;
  nameBn?: string;
  description?: string;
  categoryId?: string | null;
  brand?: string;
  sku?: string;
  barcode?: string | null;
  unit?: UnitOfMeasurement | string;
  purchasePriceMinor?: MinorUnitAmount;
  sellingPriceMinor?: MinorUnitAmount;
  trackInventory?: boolean;
  lowStockThreshold?: number;
  status?: ProductStatus;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
  parentCategoryId?: string;
}

export interface OpeningStockInput {
  productPublicId: string;
  locationPublicId?: string;
  quantity: number;
  unit: string;
  unitCostMinor: MinorUnitAmount;
  transactionDate?: string;
  description?: string;
}

export interface StockAdjustmentInput {
  productPublicId: string;
  locationPublicId?: string;
  movementType: StockMovementType.STOCK_ADJUSTMENT_IN | StockMovementType.STOCK_ADJUSTMENT_OUT;
  quantity: number;
  unit: string;
  unitCostMinor?: MinorUnitAmount; // Optional for OUT (uses WAC if not given)
  reason: StockAdjustmentReason | string;
  transactionDate?: string;
  notes?: string;
}
