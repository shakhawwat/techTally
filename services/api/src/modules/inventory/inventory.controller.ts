import { Request, Response, NextFunction } from 'express';
import {
  createProductSchema,
  updateProductSchema,
  createCategorySchema,
  openingStockSchema,
  stockAdjustmentSchema,
  reverseMovementSchema
} from './inventory.validation';
import { InventoryService } from './inventory.service';
import { StockLocationModel } from './stock-location.model';
import { ProductStatus, StockMovementType } from '@techytally/contracts';

export class InventoryController {
  // ==========================================
  // Product Catalog
  // ==========================================

  public static async listProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const search = req.query.search as string | undefined;
      const categoryId = req.query.categoryId as string | undefined;
      const status = req.query.status as ProductStatus | undefined;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const sortBy = req.query.sortBy as string | undefined;
      const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'asc';

      const result = await InventoryService.listProducts(businessId, {
        search,
        categoryId,
        status,
        page,
        limit,
        sortBy,
        sortOrder
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const input = createProductSchema.parse(req.body);

      const product = await InventoryService.createProduct(businessId, input, userId);

      res.status(201).json({
        success: true,
        data: product,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { productId } = req.params;

      if (!productId) {
        res.status(400).json({
          success: false,
          error: { code: 'MISSING_PRODUCT_ID', message: 'Product ID is required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const product = await InventoryService.getProductById(businessId, productId);

      res.status(200).json({
        success: true,
        data: product,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const { productId } = req.params;

      if (!productId) {
        res.status(400).json({
          success: false,
          error: { code: 'MISSING_PRODUCT_ID', message: 'Product ID is required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const input = updateProductSchema.parse(req.body);
      const product = await InventoryService.updateProduct(businessId, productId, input, userId);

      res.status(200).json({
        success: true,
        data: product,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async archiveProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const { productId } = req.params;

      if (!productId) {
        res.status(400).json({
          success: false,
          error: { code: 'MISSING_PRODUCT_ID', message: 'Product ID is required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const product = await InventoryService.archiveProduct(businessId, productId, userId);

      res.status(200).json({
        success: true,
        data: product,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { productId } = req.params;

      if (!productId) {
        res.status(400).json({
          success: false,
          error: { code: 'MISSING_PRODUCT_ID', message: 'Product ID is required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      await InventoryService.deleteProduct(businessId, productId);

      res.status(200).json({
        success: true,
        data: { message: `Product '${productId}' deleted successfully.` },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Categories
  // ==========================================

  public static async listCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const categories = await InventoryService.listCategories(businessId);

      res.status(200).json({
        success: true,
        data: categories,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const input = createCategorySchema.parse(req.body);

      const category = await InventoryService.createCategory(businessId, input, userId);

      res.status(201).json({
        success: true,
        data: category,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Locations
  // ==========================================

  public static async listLocations(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      await InventoryService.ensureDefaultLocation(businessId);
      const locations = await StockLocationModel.find({ businessPublicId: businessId }).sort({ code: 1 });

      res.status(200).json({
        success: true,
        data: locations.map((l) => l.toPublic()),
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Summary & Reports
  // ==========================================

  public static async getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const summary = await InventoryService.getInventorySummary(businessId);

      res.status(200).json({
        success: true,
        data: summary,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getStockList(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const locationId = req.query.locationId as string | undefined;
      const lowStockOnly = req.query.lowStock === 'true';
      const outOfStockOnly = req.query.outOfStock === 'true';
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

      const result = await InventoryService.listStockItems(businessId, {
        locationId,
        lowStockOnly,
        outOfStockOnly,
        page,
        limit
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getLowStockList(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const result = await InventoryService.listStockItems(businessId, {
        lowStockOnly: true,
        limit: 100
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getValuation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const summary = await InventoryService.getInventorySummary(businessId);
      const stock = await InventoryService.listStockItems(businessId, { limit: 100 });

      res.status(200).json({
        success: true,
        data: {
          totalValuationMinor: summary.totalStockValueMinor,
          ledgerInventoryAssetMinor: summary.ledgerInventoryAssetMinor,
          isReconciled: summary.isReconciled,
          productsWithValuation: stock.items.map((i) => ({
            productPublicId: i.productPublicId,
            productName: i.productName,
            sku: i.productSku,
            quantity: i.currentQuantity,
            unit: i.unit,
            averageCostMinor: i.averageCostMinor,
            totalValueMinor: i.totalValueMinor
          }))
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Stock Movements & Operations
  // ==========================================

  public static async listMovements(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const productId = req.query.productId as string | undefined;
      const locationId = req.query.locationId as string | undefined;
      const movementType = req.query.movementType as StockMovementType | undefined;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

      const result = await InventoryService.listMovements(businessId, {
        productId,
        locationId,
        movementType,
        page,
        limit
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordOpeningStock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const idempotencyKey =
        (req.headers['idempotency-key'] as string) || req.body.idempotencyKey;
      const input = openingStockSchema.parse(req.body);

      const result = await InventoryService.recordOpeningStock(
        businessId,
        userId,
        input,
        idempotencyKey,
        { ipAddress: req.ip, userAgent: req.get('user-agent') }
      );

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordAdjustment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const idempotencyKey =
        (req.headers['idempotency-key'] as string) || req.body.idempotencyKey;
      const input = stockAdjustmentSchema.parse(req.body);

      const result = await InventoryService.recordStockAdjustment(
        businessId,
        userId,
        input,
        idempotencyKey,
        { ipAddress: req.ip, userAgent: req.get('user-agent') }
      );

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async reverseMovement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const userId = req.user!.publicId;
      const { movementId } = req.params;

      if (!movementId) {
        res.status(400).json({
          success: false,
          error: { code: 'MISSING_MOVEMENT_ID', message: 'Movement ID is required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const input = reverseMovementSchema.parse(req.body);
      const idempotencyKey =
        (req.headers['idempotency-key'] as string) || input.idempotencyKey;

      const result = await InventoryService.reverseStockMovement(
        businessId,
        movementId,
        userId,
        input.reversalReason,
        idempotencyKey,
        { ipAddress: req.ip, userAgent: req.get('user-agent') }
      );

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }
}
