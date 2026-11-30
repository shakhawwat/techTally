import { z } from 'zod';
import {
  ProductType,
  ProductStatus,
  StockMovementType
} from '@techytally/contracts';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
  description: z.string().trim().max(500).optional(),
  parentCategoryId: z.string().trim().optional()
});

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(150),
  nameBn: z.string().trim().max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  categoryId: z.string().trim().optional(),
  brand: z.string().trim().max(100).optional(),
  sku: z.string().trim().min(1, 'Product SKU is required').max(50),
  barcode: z.string().trim().max(100).optional(),
  productType: z.nativeEnum(ProductType).optional().default(ProductType.PHYSICAL),
  unit: z.string().trim().min(1, 'Unit of measurement is required').max(30),
  purchasePriceMinor: z.number().int().min(0).optional().default(0),
  sellingPriceMinor: z.number().int().min(0).optional().default(0),
  trackInventory: z.boolean().optional().default(true),
  lowStockThreshold: z.number().min(0).optional().default(5)
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  nameBn: z.string().trim().max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  categoryId: z.string().trim().nullable().optional(),
  brand: z.string().trim().max(100).optional(),
  sku: z.string().trim().min(1).max(50).optional(),
  barcode: z.string().trim().max(100).nullable().optional(),
  unit: z.string().trim().min(1).max(30).optional(),
  purchasePriceMinor: z.number().int().min(0).optional(),
  sellingPriceMinor: z.number().int().min(0).optional(),
  trackInventory: z.boolean().optional(),
  lowStockThreshold: z.number().min(0).optional(),
  status: z.nativeEnum(ProductStatus).optional()
});

export const openingStockSchema = z.object({
  productPublicId: z.string().trim().min(1, 'Product ID is required'),
  locationPublicId: z.string().trim().optional(),
  quantity: z.number().positive('Quantity must be greater than zero'),
  unit: z.string().trim().min(1, 'Unit is required'),
  unitCostMinor: z.number().int().min(0, 'Unit cost cannot be negative'),
  transactionDate: z.string().optional(),
  description: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(128).optional()
});

export const stockAdjustmentSchema = z.object({
  productPublicId: z.string().trim().min(1, 'Product ID is required'),
  locationPublicId: z.string().trim().optional(),
  movementType: z.enum([
    StockMovementType.STOCK_ADJUSTMENT_IN,
    StockMovementType.STOCK_ADJUSTMENT_OUT
  ]),
  quantity: z.number().positive('Quantity must be greater than zero'),
  unit: z.string().trim().min(1, 'Unit is required'),
  unitCostMinor: z.number().int().min(0).optional(),
  reason: z.string().trim().min(1, 'Adjustment reason is required').max(200),
  transactionDate: z.string().optional(),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(128).optional()
});

export const reverseMovementSchema = z.object({
  reversalReason: z.string().trim().min(1, 'Reversal reason is required').max(250),
  idempotencyKey: z.string().trim().max(128).optional()
});
