import { ClientSession } from 'mongoose';
import {
  CurrencyCode,
  ProductPublic,
  ProductCategoryPublic,
  StockMovementPublic,
  StockItemPublic,
  InventorySummaryPublic,
  ProductStatus,
  ProductType,
  StockMovementType,
  StockMovementStatus,
  JournalSourceType,
  CreateProductInput,
  UpdateProductInput,
  CreateCategoryInput,
  OpeningStockInput,
  StockAdjustmentInput
} from '@techytally/contracts';
import { databaseManager } from '../../database/connection';
import { AuditService } from '../audit/audit.service';
import { AccountingService } from '../accounting/accounting.service';
import { AccountModel } from '../accounting/account.model';
import { ProductModel, IProductDocument } from './product.model';
import { ProductCategoryModel } from './product-category.model';
import { StockLocationModel, IStockLocationDocument } from './stock-location.model';
import { StockMovementModel } from './stock-movement.model';
import { StockItemModel, IStockItemDocument } from './stock-item.model';
import { UnitEngine } from './units';

export class InventoryService {
  /**
   * Ensures default stock location ("MAIN") exists for the business.
   */
  public static async ensureDefaultLocation(
    businessPublicId: string,
    session?: ClientSession
  ): Promise<IStockLocationDocument> {
    let loc = await StockLocationModel.findOne(
      { businessPublicId, isDefault: true },
      null,
      { session }
    );

    if (!loc) {
      loc = await StockLocationModel.findOne(
        { businessPublicId, code: 'MAIN' },
        null,
        { session }
      );
    }

    if (!loc) {
      const created = new StockLocationModel({
        businessPublicId,
        name: 'Main Store',
        code: 'MAIN',
        isDefault: true,
        status: 'ACTIVE'
      });
      await created.save({ session });
      return created;
    }

    return loc;
  }

  /**
   * Ensures default canonical product categories exist for the business.
   */
  public static async ensureDefaultCategories(
    businessPublicId: string,
    session?: ClientSession
  ): Promise<void> {
    const existingCount = await ProductCategoryModel.countDocuments(
      { businessPublicId },
      { session }
    );
    if (existingCount > 0) {
      return;
    }

    const defaultNames = [
      'Grocery',
      'Electronics',
      'Clothing',
      'Pharmacy',
      'Stationery',
      'Hardware',
      'General Products'
    ];

    const toInsert = defaultNames.map((name) => ({
      businessPublicId,
      name,
      status: 'ACTIVE'
    }));

    await ProductCategoryModel.insertMany(toInsert, { session });
  }

  // ==========================================
  // Product Category Management
  // ==========================================

  public static async createCategory(
    businessPublicId: string,
    input: CreateCategoryInput,
    userId: string
  ): Promise<ProductCategoryPublic> {
    const name = input.name.trim();
    if (!name) {
      throw new Error('Category name is required.');
    }

    const existing = await ProductCategoryModel.findOne({
      businessPublicId,
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    });
    if (existing) {
      throw new Error(`Category '${name}' already exists for this business.`);
    }

    if (input.parentCategoryId) {
      const parent = await ProductCategoryModel.findOne({
        businessPublicId,
        publicId: input.parentCategoryId
      });
      if (!parent) {
        throw new Error('Parent category not found or does not belong to this business.');
      }
    }

    const category = new ProductCategoryModel({
      businessPublicId,
      name,
      description: input.description?.trim() || null,
      parentCategoryPublicId: input.parentCategoryId || null,
      status: 'ACTIVE'
    });

    await category.save();

    await AuditService.record({
      eventType: 'INVENTORY.CATEGORY_CREATED',
      actor: { userId },
      target: {
        businessId: businessPublicId,
        entityType: 'ProductCategory',
        entityId: category.publicId
      },
      details: { name: category.name },
      status: 'SUCCESS'
    });

    return category.toPublic();
  }

  public static async listCategories(
    businessPublicId: string
  ): Promise<ProductCategoryPublic[]> {
    await InventoryService.ensureDefaultCategories(businessPublicId);
    const categories = await ProductCategoryModel.find({ businessPublicId }).sort({ name: 1 });
    return categories.map((c) => c.toPublic());
  }

  // ==========================================
  // Product Catalog Management
  // ==========================================

  public static async createProduct(
    businessPublicId: string,
    input: CreateProductInput,
    userId: string
  ): Promise<ProductPublic> {
    const name = input.name.trim();
    if (!name) {
      throw new Error('Product name is required.');
    }

    const sku = input.sku.trim().toUpperCase();
    if (!sku) {
      throw new Error('Product SKU is required.');
    }

    // Check unique SKU
    const existingSku = await ProductModel.findOne({ businessPublicId, sku });
    if (existingSku) {
      throw new Error(`Product with SKU '${sku}' already exists in this business.`);
    }

    // Check unique Barcode if provided
    if (input.barcode && input.barcode.trim()) {
      const barcode = input.barcode.trim();
      const existingBarcode = await ProductModel.findOne({ businessPublicId, barcode });
      if (existingBarcode) {
        throw new Error(`Product with barcode '${barcode}' already exists in this business.`);
      }
    }

    // Validate category if provided
    let categoryName: string | null = null;
    if (input.categoryId) {
      const category = await ProductCategoryModel.findOne({
        businessPublicId,
        publicId: input.categoryId
      });
      if (!category) {
        throw new Error('Category not found or does not belong to this business.');
      }
      categoryName = category.name;
    }

    const normalizedUnit = UnitEngine.normalizeUnitCode(input.unit);

    const product = new ProductModel({
      businessPublicId,
      name,
      nameBn: input.nameBn?.trim() || null,
      description: input.description?.trim() || null,
      categoryPublicId: input.categoryId || null,
      brand: input.brand?.trim() || null,
      sku,
      barcode: input.barcode?.trim() || null,
      productType: input.productType || ProductType.PHYSICAL,
      unit: normalizedUnit,
      purchasePriceMinor: input.purchasePriceMinor ?? 0,
      sellingPriceMinor: input.sellingPriceMinor ?? 0,
      trackInventory: input.trackInventory ?? true,
      lowStockThreshold: input.lowStockThreshold ?? 5,
      status: ProductStatus.ACTIVE,
      createdBy: userId,
      schemaVersion: 1
    });

    await product.save();

    await AuditService.record({
      eventType: 'INVENTORY.PRODUCT_CREATED',
      actor: { userId },
      target: {
        businessId: businessPublicId,
        entityType: 'Product',
        entityId: product.publicId
      },
      details: { sku: product.sku, name: product.name },
      status: 'SUCCESS'
    });

    return product.toPublic(categoryName);
  }

  public static async updateProduct(
    businessPublicId: string,
    productId: string,
    input: UpdateProductInput,
    userId: string
  ): Promise<ProductPublic> {
    const product = await ProductModel.findOne({ businessPublicId, publicId: productId });
    if (!product) {
      throw new Error(`Product '${productId}' not found.`);
    }

    if (input.sku !== undefined) {
      const newSku = input.sku.trim().toUpperCase();
      if (!newSku) {
        throw new Error('Product SKU cannot be empty.');
      }
      if (newSku !== product.sku) {
        const existingSku = await ProductModel.findOne({ businessPublicId, sku: newSku });
        if (existingSku) {
          throw new Error(`Product with SKU '${newSku}' already exists in this business.`);
        }
        product.sku = newSku;
      }
    }

    if (input.barcode !== undefined) {
      const newBarcode = input.barcode ? input.barcode.trim() : null;
      if (newBarcode && newBarcode !== product.barcode) {
        const existingBarcode = await ProductModel.findOne({ businessPublicId, barcode: newBarcode });
        if (existingBarcode) {
          throw new Error(`Product with barcode '${newBarcode}' already exists in this business.`);
        }
      }
      product.barcode = newBarcode;
    }

    let categoryName: string | null = null;
    if (input.categoryId !== undefined) {
      if (input.categoryId) {
        const category = await ProductCategoryModel.findOne({
          businessPublicId,
          publicId: input.categoryId
        });
        if (!category) {
          throw new Error('Category not found or does not belong to this business.');
        }
        product.categoryPublicId = input.categoryId;
        categoryName = category.name;
      } else {
        product.categoryPublicId = null;
      }
    } else if (product.categoryPublicId) {
      const cat = await ProductCategoryModel.findOne({
        businessPublicId,
        publicId: product.categoryPublicId
      });
      categoryName = cat?.name ?? null;
    }

    if (input.name !== undefined) product.name = input.name.trim();
    if (input.nameBn !== undefined) product.nameBn = input.nameBn?.trim() || null;
    if (input.description !== undefined) product.description = input.description?.trim() || null;
    if (input.brand !== undefined) product.brand = input.brand?.trim() || null;
    if (input.unit !== undefined) product.unit = UnitEngine.normalizeUnitCode(input.unit);
    if (input.purchasePriceMinor !== undefined) product.purchasePriceMinor = input.purchasePriceMinor;
    if (input.sellingPriceMinor !== undefined) product.sellingPriceMinor = input.sellingPriceMinor;
    if (input.trackInventory !== undefined) product.trackInventory = input.trackInventory;
    if (input.lowStockThreshold !== undefined) product.lowStockThreshold = input.lowStockThreshold;
    if (input.status !== undefined) product.status = input.status;

    await product.save();

    await AuditService.record({
      eventType: 'INVENTORY.PRODUCT_UPDATED',
      actor: { userId },
      target: {
        businessId: businessPublicId,
        entityType: 'Product',
        entityId: product.publicId
      },
      details: { sku: product.sku, name: product.name },
      status: 'SUCCESS'
    });

    const stockItem = await StockItemModel.findOne({ businessPublicId, productPublicId: product.publicId });
    const publicPrd = product.toPublic(categoryName);
    if (stockItem) {
      publicPrd.currentStockQuantity = stockItem.currentQuantity;
      publicPrd.stockValuationMinor = stockItem.totalValueMinor;
    }

    return publicPrd;
  }

  public static async archiveProduct(
    businessPublicId: string,
    productId: string,
    userId: string
  ): Promise<ProductPublic> {
    const product = await ProductModel.findOne({ businessPublicId, publicId: productId });
    if (!product) {
      throw new Error(`Product '${productId}' not found.`);
    }

    product.status = ProductStatus.ARCHIVED;
    await product.save();

    await AuditService.record({
      eventType: 'INVENTORY.PRODUCT_ARCHIVED',
      actor: { userId },
      target: {
        businessId: businessPublicId,
        entityType: 'Product',
        entityId: product.publicId
      },
      details: { sku: product.sku, name: product.name },
      status: 'SUCCESS'
    });

    return product.toPublic();
  }

  public static async deleteProduct(
    businessPublicId: string,
    productId: string
  ): Promise<void> {
    const product = await ProductModel.findOne({ businessPublicId, publicId: productId });
    if (!product) {
      throw new Error(`Product '${productId}' not found.`);
    }

    // Check if product has historical movements or stock
    const movementCount = await StockMovementModel.countDocuments({
      businessPublicId,
      productPublicId: productId
    });

    if (movementCount > 0) {
      throw new Error(
        `Cannot delete product '${product.name}' (${product.sku}) because it has ${movementCount} historical stock movement(s). You can archive it instead.`
      );
    }

    await ProductModel.deleteOne({ businessPublicId, publicId: productId });
    await StockItemModel.deleteOne({ businessPublicId, productPublicId: productId });
  }

  public static async getProductById(
    businessPublicId: string,
    productId: string
  ): Promise<ProductPublic> {
    const product = await ProductModel.findOne({ businessPublicId, publicId: productId });
    if (!product) {
      throw new Error(`Product '${productId}' not found.`);
    }

    let categoryName: string | null = null;
    if (product.categoryPublicId) {
      const category = await ProductCategoryModel.findOne({
        businessPublicId,
        publicId: product.categoryPublicId
      });
      categoryName = category?.name ?? null;
    }

    const stockItem = await StockItemModel.findOne({
      businessPublicId,
      productPublicId: product.publicId
    });

    const publicPrd = product.toPublic(categoryName);
    if (stockItem) {
      publicPrd.currentStockQuantity = stockItem.currentQuantity;
      publicPrd.stockValuationMinor = stockItem.totalValueMinor;
    } else {
      publicPrd.currentStockQuantity = 0;
      publicPrd.stockValuationMinor = 0;
    }

    return publicPrd;
  }

  public static async listProducts(
    businessPublicId: string,
    options: {
      search?: string;
      categoryId?: string;
      status?: ProductStatus;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<{ products: ProductPublic[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { businessPublicId };

    if (options.status) {
      filter.status = options.status;
    } else {
      filter.status = { $ne: ProductStatus.ARCHIVED };
    }

    if (options.categoryId) {
      filter.categoryPublicId = options.categoryId;
    }

    if (options.search && options.search.trim()) {
      const term = options.search.trim();
      filter.$or = [
        { name: { $regex: term, $options: 'i' } },
        { nameBn: { $regex: term, $options: 'i' } },
        { sku: { $regex: term, $options: 'i' } },
        { barcode: { $regex: term, $options: 'i' } },
        { brand: { $regex: term, $options: 'i' } }
      ];
    }

    const sortField = options.sortBy || 'name';
    const sortDir = options.sortOrder === 'desc' ? -1 : 1;
    const sort: Record<string, 1 | -1> = { [sortField]: sortDir };

    const [products, total] = await Promise.all([
      ProductModel.find(filter).sort(sort).skip(skip).limit(limit),
      ProductModel.countDocuments(filter)
    ]);

    const productIds = products.map((p) => p.publicId);
    const categoryIds = products
      .map((p) => p.categoryPublicId)
      .filter((id): id is string => Boolean(id));

    const [stockItems, categories] = await Promise.all([
      StockItemModel.find({ businessPublicId, productPublicId: { $in: productIds } }),
      ProductCategoryModel.find({ businessPublicId, publicId: { $in: categoryIds } })
    ]);

    const stockMap = new Map<string, IStockItemDocument>();
    for (const item of stockItems) {
      stockMap.set(item.productPublicId, item);
    }

    const catMap = new Map<string, string>();
    for (const cat of categories) {
      catMap.set(cat.publicId, cat.name);
    }

    const result = products.map((p) => {
      const catName = p.categoryPublicId ? catMap.get(p.categoryPublicId) ?? null : null;
      const pub = p.toPublic(catName);
      const stock = stockMap.get(p.publicId);
      if (stock) {
        pub.currentStockQuantity = stock.currentQuantity;
        pub.stockValuationMinor = stock.totalValueMinor;
      } else {
        pub.currentStockQuantity = 0;
        pub.stockValuationMinor = 0;
      }
      return pub;
    });

    return { products: result, total, page, limit };
  }

  // ==========================================
  // Opening Stock Entry
  // ==========================================

  public static async recordOpeningStock(
    businessPublicId: string,
    userId: string,
    input: OpeningStockInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ movement: StockMovementPublic; stockItem: StockItemPublic }> {
    return databaseManager.withTransaction(async (session: ClientSession) => {
      // 1. Idempotency Check
      if (idempotencyKey) {
        const existingMovement = await StockMovementModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingMovement) {
          const item = await StockItemModel.findOne(
            { businessPublicId, productPublicId: existingMovement.productPublicId },
            null,
            { session }
          );
          const prd = await ProductModel.findOne(
            { businessPublicId, publicId: existingMovement.productPublicId },
            null,
            { session }
          );
          const loc = await StockLocationModel.findOne(
            { businessPublicId, publicId: existingMovement.locationPublicId },
            null,
            { session }
          );
          return {
            movement: existingMovement.toPublic(prd?.name, prd?.sku, loc?.name),
            stockItem: item!.toPublic(
              prd?.name ?? '',
              prd?.sku ?? '',
              loc?.name ?? '',
              prd?.lowStockThreshold ?? 5
            )
          };
        }
      }

      // 2. Validate Product
      const product = await ProductModel.findOne(
        { businessPublicId, publicId: input.productPublicId },
        null,
        { session }
      );
      if (!product) {
        throw new Error(`Product '${input.productPublicId}' not found.`);
      }
      if (!product.trackInventory) {
        throw new Error(`Product '${product.name}' does not track inventory.`);
      }

      // 3. Resolve Location
      let location: IStockLocationDocument;
      if (input.locationPublicId) {
        const found = await StockLocationModel.findOne(
          { businessPublicId, publicId: input.locationPublicId },
          null,
          { session }
        );
        if (!found) {
          throw new Error(`Stock location '${input.locationPublicId}' not found.`);
        }
        location = found;
      } else {
        location = await InventoryService.ensureDefaultLocation(businessPublicId, session);
      }

      // 4. Validate Quantity & Unit
      UnitEngine.assertValidQuantity(input.quantity, 'Opening quantity');
      const normalizedUnit = UnitEngine.normalizeUnitCode(input.unit);
      UnitEngine.assertCompatibleUnits(normalizedUnit, product.unit);

      // Convert quantity to product's standard unit
      const canonicalQuantity = UnitEngine.convertQuantity(
        input.quantity,
        normalizedUnit,
        product.unit
      );

      if (input.unitCostMinor < 0) {
        throw new Error('Unit acquisition cost cannot be negative.');
      }

      const totalValueMinor = Math.round(canonicalQuantity * input.unitCostMinor);

      // 5. Prevent Duplicate Opening Stock
      const existingOpening = await StockMovementModel.findOne(
        {
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId,
          movementType: StockMovementType.OPENING_STOCK,
          status: StockMovementStatus.POSTED
        },
        null,
        { session }
      );
      if (existingOpening) {
        throw new Error(
          `DUPLICATE_OPENING_STOCK: Opening stock has already been recorded for '${product.name}' at location '${location.name}'.`
        );
      }

      // 6. Ensure Canonical Accounts Exist
      let invAccount = await AccountModel.findOne(
        { businessPublicId, accountCode: '1200' },
        null,
        { session }
      );
      let equityAccount = await AccountModel.findOne(
        { businessPublicId, accountCode: '3900' },
        null,
        { session }
      );

      if (!invAccount || !equityAccount) {
        await AccountingService.provisionDefaultAccounts(businessPublicId, session);
        invAccount = await AccountModel.findOne(
          { businessPublicId, accountCode: '1200' },
          null,
          { session }
        );
        equityAccount = await AccountModel.findOne(
          { businessPublicId, accountCode: '3900' },
          null,
          { session }
        );
      }

      if (!invAccount || !equityAccount) {
        throw new Error('Failed to resolve canonical Inventory (1200) or Opening Balance Equity (3900) accounts.');
      }

      // 7. Post Double-Entry Journal Atomically
      const sourceRef = `OPN-${product.publicId}-${location.publicId}`;
      const journal = await AccountingService.postJournal(
        {
          businessPublicId,
          transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
          sourceType: JournalSourceType.OPENING_BALANCE,
          sourceReference: sourceRef,
          description: `Opening stock for ${product.name} (${canonicalQuantity} ${product.unit} @ ৳${(input.unitCostMinor / 100).toFixed(2)})`,
          currency: CurrencyCode.BDT,
          lines: [
            {
              accountPublicId: invAccount.publicId,
              debitAmount: totalValueMinor,
              creditAmount: 0,
              description: `Inventory Asset - ${product.name} opening stock`
            },
            {
              accountPublicId: equityAccount.publicId,
              debitAmount: 0,
              creditAmount: totalValueMinor,
              description: `Opening Balance Equity - ${product.name} opening valuation`
            }
          ],
          idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
          createdByUserPublicId: userId,
          auditMetadata
        },
        session
      );

      // 8. Record Authoritative Stock Movement
      const movement = new StockMovementModel({
        businessPublicId,
        productPublicId: product.publicId,
        locationPublicId: location.publicId,
        movementType: StockMovementType.OPENING_STOCK,
        quantityIn: canonicalQuantity,
        quantityOut: 0,
        unit: product.unit,
        unitCostMinor: input.unitCostMinor,
        totalCostMinor: totalValueMinor,
        transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
        sourceReference: sourceRef,
        idempotencyKey: idempotencyKey || null,
        journalPublicId: journal.id,
        status: StockMovementStatus.POSTED,
        reason: 'Opening stock entry',
        notes: input.description?.trim() || null,
        createdBy: userId,
        auditMetadata
      });
      await movement.save({ session });

      // 9. Upsert Stock Projection Item Atomically
      let stockItem = await StockItemModel.findOne(
        {
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId
        },
        null,
        { session }
      );

      if (!stockItem) {
        stockItem = new StockItemModel({
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId,
          currentQuantity: canonicalQuantity,
          unit: product.unit,
          averageCostMinor: input.unitCostMinor,
          totalValueMinor: totalValueMinor,
          openingQuantity: canonicalQuantity,
          openingValueMinor: totalValueMinor,
          totalQuantityIn: canonicalQuantity,
          totalQuantityOut: 0,
          lastMovementDate: movement.transactionDate
        });
      } else {
        stockItem.currentQuantity += canonicalQuantity;
        stockItem.totalValueMinor += totalValueMinor;
        stockItem.averageCostMinor =
          stockItem.currentQuantity > 0
            ? Math.floor(stockItem.totalValueMinor / stockItem.currentQuantity)
            : 0;
        stockItem.openingQuantity += canonicalQuantity;
        stockItem.openingValueMinor += totalValueMinor;
        stockItem.totalQuantityIn += canonicalQuantity;
        stockItem.lastMovementDate = movement.transactionDate;
      }
      await stockItem.save({ session });

      // Update purchasePrice on product if previously 0
      if (product.purchasePriceMinor === 0) {
        product.purchasePriceMinor = input.unitCostMinor;
        await product.save({ session });
      }

      await AuditService.record({
        eventType: 'INVENTORY.OPENING_STOCK_RECORDED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'StockMovement',
          entityId: movement.publicId
        },
        details: {
          product: product.name,
          quantity: canonicalQuantity,
          unit: product.unit,
          totalValueMinor
        },
        status: 'SUCCESS'
      });

      return {
        movement: movement.toPublic(product.name, product.sku, location.name),
        stockItem: stockItem.toPublic(
          product.name,
          product.sku,
          location.name,
          product.lowStockThreshold
        )
      };
    });
  }

  // ==========================================
  // Stock Adjustment Engine (In & Out)
  // ==========================================

  public static async recordStockAdjustment(
    businessPublicId: string,
    userId: string,
    input: StockAdjustmentInput,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ movement: StockMovementPublic; stockItem: StockItemPublic }> {
    return databaseManager.withTransaction(async (session: ClientSession) => {
      // 1. Idempotency Check
      if (idempotencyKey) {
        const existingMovement = await StockMovementModel.findOne(
          { businessPublicId, idempotencyKey },
          null,
          { session }
        );
        if (existingMovement) {
          const item = await StockItemModel.findOne(
            { businessPublicId, productPublicId: existingMovement.productPublicId },
            null,
            { session }
          );
          const prd = await ProductModel.findOne(
            { businessPublicId, publicId: existingMovement.productPublicId },
            null,
            { session }
          );
          const loc = await StockLocationModel.findOne(
            { businessPublicId, publicId: existingMovement.locationPublicId },
            null,
            { session }
          );
          return {
            movement: existingMovement.toPublic(prd?.name, prd?.sku, loc?.name),
            stockItem: item!.toPublic(
              prd?.name ?? '',
              prd?.sku ?? '',
              loc?.name ?? '',
              prd?.lowStockThreshold ?? 5
            )
          };
        }
      }

      // 2. Validate Product & Location
      const product = await ProductModel.findOne(
        { businessPublicId, publicId: input.productPublicId },
        null,
        { session }
      );
      if (!product) {
        throw new Error(`Product '${input.productPublicId}' not found.`);
      }
      if (!product.trackInventory) {
        throw new Error(`Product '${product.name}' does not track inventory.`);
      }

      let location: IStockLocationDocument;
      if (input.locationPublicId) {
        const found = await StockLocationModel.findOne(
          { businessPublicId, publicId: input.locationPublicId },
          null,
          { session }
        );
        if (!found) {
          throw new Error(`Stock location '${input.locationPublicId}' not found.`);
        }
        location = found;
      } else {
        location = await InventoryService.ensureDefaultLocation(businessPublicId, session);
      }

      // 3. Validate Quantity
      UnitEngine.assertValidQuantity(input.quantity, 'Adjustment quantity');
      const normalizedUnit = UnitEngine.normalizeUnitCode(input.unit);
      UnitEngine.assertCompatibleUnits(normalizedUnit, product.unit);
      const canonicalQuantity = UnitEngine.convertQuantity(
        input.quantity,
        normalizedUnit,
        product.unit
      );

      // 4. Retrieve Current Stock Projection
      let stockItem = await StockItemModel.findOne(
        {
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId
        },
        null,
        { session }
      );

      if (!stockItem) {
        stockItem = new StockItemModel({
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId,
          currentQuantity: 0,
          unit: product.unit,
          averageCostMinor: 0,
          totalValueMinor: 0,
          openingQuantity: 0,
          openingValueMinor: 0,
          totalQuantityIn: 0,
          totalQuantityOut: 0
        });
      }

      // Ensure Canonical Accounts Exist
      let invAccount = await AccountModel.findOne(
        { businessPublicId, accountCode: '1200' },
        null,
        { session }
      );
      let expenseAccount = await AccountModel.findOne(
        { businessPublicId, accountCode: '6000' },
        null,
        { session }
      );

      if (!invAccount || !expenseAccount) {
        await AccountingService.provisionDefaultAccounts(businessPublicId, session);
        invAccount = await AccountModel.findOne(
          { businessPublicId, accountCode: '1200' },
          null,
          { session }
        );
        expenseAccount = await AccountModel.findOne(
          { businessPublicId, accountCode: '6000' },
          null,
          { session }
        );
      }

      if (!invAccount || !expenseAccount) {
        throw new Error('Failed to resolve Inventory (1200) or Operating Expenses (6000) accounts.');
      }

      let financialImpactMinor = 0;
      let effectiveUnitCostMinor = 0;
      const isAdjustmentOut = input.movementType === StockMovementType.STOCK_ADJUSTMENT_OUT;

      if (isAdjustmentOut) {
        // STOCK ADJUSTMENT OUT (Damaged, Lost, Shortage)
        if (stockItem.currentQuantity < canonicalQuantity) {
          throw new Error(
            `INSUFFICIENT_STOCK: Cannot deduct ${canonicalQuantity} ${product.unit}. Current stock on hand is only ${stockItem.currentQuantity} ${product.unit}.`
          );
        }

        // Weighted Average Cost proportional valuation
        if (stockItem.currentQuantity === canonicalQuantity) {
          // Complete stock liquidation - clear full value to prevent rounding poisha remnants
          financialImpactMinor = stockItem.totalValueMinor;
        } else {
          financialImpactMinor = Math.floor(
            (canonicalQuantity * stockItem.totalValueMinor) / stockItem.currentQuantity
          );
        }

        effectiveUnitCostMinor =
          canonicalQuantity > 0 ? Math.round(financialImpactMinor / canonicalQuantity) : 0;

        // Post Journal: DR Operating Expenses (6000), CR Inventory Asset (1200)
        const journal = await AccountingService.postJournal(
          {
            businessPublicId,
            transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
            sourceType: JournalSourceType.INVENTORY_ADJUSTMENT,
            sourceReference: `ADJ-OUT-${product.publicId}-${Date.now().toString(36)}`,
            description: `Stock loss adjustment for ${product.name} (-${canonicalQuantity} ${product.unit}): ${input.reason}`,
            currency: CurrencyCode.BDT,
            lines: [
              {
                accountPublicId: expenseAccount.publicId,
                debitAmount: financialImpactMinor,
                creditAmount: 0,
                description: `Inventory write-off / loss - ${input.reason}`
              },
              {
                accountPublicId: invAccount.publicId,
                debitAmount: 0,
                creditAmount: financialImpactMinor,
                description: `Inventory Asset reduction - ${product.name}`
              }
            ],
            idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
            createdByUserPublicId: userId,
            auditMetadata
          },
          session
        );

        // Update Projection
        stockItem.currentQuantity -= canonicalQuantity;
        stockItem.totalValueMinor -= financialImpactMinor;
        stockItem.averageCostMinor =
          stockItem.currentQuantity > 0
            ? Math.floor(stockItem.totalValueMinor / stockItem.currentQuantity)
            : 0;
        stockItem.totalQuantityOut += canonicalQuantity;
        stockItem.lastMovementDate = new Date();
        await stockItem.save({ session });

        // Record Movement
        const movement = new StockMovementModel({
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId,
          movementType: StockMovementType.STOCK_ADJUSTMENT_OUT,
          quantityIn: 0,
          quantityOut: canonicalQuantity,
          unit: product.unit,
          unitCostMinor: effectiveUnitCostMinor,
          totalCostMinor: financialImpactMinor,
          transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
          sourceReference: `ADJ-OUT-${product.publicId}`,
          idempotencyKey: idempotencyKey || null,
          journalPublicId: journal.id,
          status: StockMovementStatus.POSTED,
          reason: input.reason,
          notes: input.notes?.trim() || null,
          createdBy: userId,
          auditMetadata
        });
        await movement.save({ session });

        await AuditService.record({
          eventType: 'INVENTORY.ADJUSTMENT_OUT_RECORDED',
          actor: { userId },
          target: {
            businessId: businessPublicId,
            entityType: 'StockMovement',
            entityId: movement.publicId
          },
          details: {
            product: product.name,
            quantity: canonicalQuantity,
            unit: product.unit,
            financialImpactMinor,
            reason: input.reason
          },
          status: 'SUCCESS'
        });

        return {
          movement: movement.toPublic(product.name, product.sku, location.name),
          stockItem: stockItem.toPublic(
            product.name,
            product.sku,
            location.name,
            product.lowStockThreshold
          )
        };
      } else {
        // STOCK ADJUSTMENT IN (Physical Count Surplus, Found Stock)
        effectiveUnitCostMinor =
          input.unitCostMinor ??
          (stockItem.averageCostMinor > 0 ? stockItem.averageCostMinor : product.purchasePriceMinor);

        financialImpactMinor = Math.round(canonicalQuantity * effectiveUnitCostMinor);

        // Post Journal: DR Inventory Asset (1200), CR Operating Expenses (6000)
        const journal = await AccountingService.postJournal(
          {
            businessPublicId,
            transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
            sourceType: JournalSourceType.INVENTORY_ADJUSTMENT,
            sourceReference: `ADJ-IN-${product.publicId}-${Date.now().toString(36)}`,
            description: `Stock surplus adjustment for ${product.name} (+${canonicalQuantity} ${product.unit}): ${input.reason}`,
            currency: CurrencyCode.BDT,
            lines: [
              {
                accountPublicId: invAccount.publicId,
                debitAmount: financialImpactMinor,
                creditAmount: 0,
                description: `Inventory Asset surplus addition - ${product.name}`
              },
              {
                accountPublicId: expenseAccount.publicId,
                debitAmount: 0,
                creditAmount: financialImpactMinor,
                description: `Operating Expenses recovery / inventory surplus - ${input.reason}`
              }
            ],
            idempotencyKey: idempotencyKey ? `jrn_${idempotencyKey}` : undefined,
            createdByUserPublicId: userId,
            auditMetadata
          },
          session
        );

        // Update Projection
        stockItem.currentQuantity += canonicalQuantity;
        stockItem.totalValueMinor += financialImpactMinor;
        stockItem.averageCostMinor =
          stockItem.currentQuantity > 0
            ? Math.floor(stockItem.totalValueMinor / stockItem.currentQuantity)
            : 0;
        stockItem.totalQuantityIn += canonicalQuantity;
        stockItem.lastMovementDate = new Date();
        await stockItem.save({ session });

        // Record Movement
        const movement = new StockMovementModel({
          businessPublicId,
          productPublicId: product.publicId,
          locationPublicId: location.publicId,
          movementType: StockMovementType.STOCK_ADJUSTMENT_IN,
          quantityIn: canonicalQuantity,
          quantityOut: 0,
          unit: product.unit,
          unitCostMinor: effectiveUnitCostMinor,
          totalCostMinor: financialImpactMinor,
          transactionDate: input.transactionDate ? new Date(input.transactionDate) : new Date(),
          sourceReference: `ADJ-IN-${product.publicId}`,
          idempotencyKey: idempotencyKey || null,
          journalPublicId: journal.id,
          status: StockMovementStatus.POSTED,
          reason: input.reason,
          notes: input.notes?.trim() || null,
          createdBy: userId,
          auditMetadata
        });
        await movement.save({ session });

        await AuditService.record({
          eventType: 'INVENTORY.ADJUSTMENT_IN_RECORDED',
          actor: { userId },
          target: {
            businessId: businessPublicId,
            entityType: 'StockMovement',
            entityId: movement.publicId
          },
          details: {
            product: product.name,
            quantity: canonicalQuantity,
            unit: product.unit,
            financialImpactMinor,
            reason: input.reason
          },
          status: 'SUCCESS'
        });

        return {
          movement: movement.toPublic(product.name, product.sku, location.name),
          stockItem: stockItem.toPublic(
            product.name,
            product.sku,
            location.name,
            product.lowStockThreshold
          )
        };
      }
    });
  }

  // ==========================================
  // Reversal of Stock Movements
  // ==========================================

  public static async reverseStockMovement(
    businessPublicId: string,
    movementPublicId: string,
    userId: string,
    reversalReason: string,
    idempotencyKey?: string,
    auditMetadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ reversalMovement: StockMovementPublic; stockItem: StockItemPublic }> {
    return databaseManager.withTransaction(async (session: ClientSession) => {
      const original = await StockMovementModel.findOne(
        { businessPublicId, publicId: movementPublicId },
        null,
        { session }
      );
      if (!original) {
        throw new Error(`Stock movement '${movementPublicId}' not found.`);
      }

      if (original.status === StockMovementStatus.REVERSED || original.reversedByMovementPublicId) {
        throw new Error(`Stock movement '${movementPublicId}' has already been reversed.`);
      }

      if (original.movementType === StockMovementType.REVERSAL) {
        throw new Error('Cannot reverse a reversal stock movement.');
      }

      // Check product and stock projection
      const product = await ProductModel.findOne(
        { businessPublicId, publicId: original.productPublicId },
        null,
        { session }
      );
      const location = await StockLocationModel.findOne(
        { businessPublicId, publicId: original.locationPublicId },
        null,
        { session }
      );
      const stockItem = await StockItemModel.findOne(
        {
          businessPublicId,
          productPublicId: original.productPublicId,
          locationPublicId: original.locationPublicId
        },
        null,
        { session }
      );

      if (!product || !stockItem) {
        throw new Error('Associated product or stock record not found.');
      }

      // Reverse linked accounting journal entry if present
      let reversalJournalId: string | null = null;
      if (original.journalPublicId) {
        const revJournal = await AccountingService.reverseJournal(
          {
            businessPublicId,
            originalJournalPublicId: original.journalPublicId,
            reversalReason: `Compensating reversal of stock movement ${original.publicId}: ${reversalReason}`,
            idempotencyKey: idempotencyKey ? `rev_jrn_${idempotencyKey}` : undefined,
            createdByUserPublicId: userId,
            auditMetadata
          },
          session
        );
        reversalJournalId = revJournal.id;
      }

      // Calculate reversing quantities and values
      let newQuantityIn = 0;
      let newQuantityOut = 0;

      if (original.quantityOut > 0) {
        // Original was an OUT movement (e.g. adjustment out). Reversal restores the stock!
        newQuantityIn = original.quantityOut;
        newQuantityOut = 0;

        stockItem.currentQuantity += original.quantityOut;
        stockItem.totalValueMinor += original.totalCostMinor;
        stockItem.averageCostMinor =
          stockItem.currentQuantity > 0
            ? Math.floor(stockItem.totalValueMinor / stockItem.currentQuantity)
            : 0;
        stockItem.totalQuantityOut = Math.max(0, stockItem.totalQuantityOut - original.quantityOut);
      } else if (original.quantityIn > 0) {
        // Original was an IN movement (e.g. opening stock or adjustment in). Reversal removes the stock!
        if (stockItem.currentQuantity < original.quantityIn) {
          throw new Error(
            `Cannot reverse movement: remaining stock (${stockItem.currentQuantity} ${original.unit}) is less than the movement quantity (${original.quantityIn} ${original.unit}).`
          );
        }
        newQuantityIn = 0;
        newQuantityOut = original.quantityIn;

        stockItem.currentQuantity -= original.quantityIn;
        stockItem.totalValueMinor = Math.max(0, stockItem.totalValueMinor - original.totalCostMinor);
        stockItem.averageCostMinor =
          stockItem.currentQuantity > 0
            ? Math.floor(stockItem.totalValueMinor / stockItem.currentQuantity)
            : 0;
        stockItem.totalQuantityIn = Math.max(0, stockItem.totalQuantityIn - original.quantityIn);
      }

      stockItem.lastMovementDate = new Date();
      await stockItem.save({ session });

      // Create Compensating Reversal Movement
      const reversalMovement = new StockMovementModel({
        businessPublicId,
        productPublicId: original.productPublicId,
        locationPublicId: original.locationPublicId,
        movementType: StockMovementType.REVERSAL,
        quantityIn: newQuantityIn,
        quantityOut: newQuantityOut,
        unit: original.unit,
        unitCostMinor: original.unitCostMinor,
        totalCostMinor: original.totalCostMinor,
        transactionDate: new Date(),
        sourceReference: `REV-${original.publicId}`,
        idempotencyKey: idempotencyKey || null,
        journalPublicId: reversalJournalId,
        status: StockMovementStatus.POSTED,
        reversalOfMovementPublicId: original.publicId,
        reason: reversalReason,
        notes: `Compensating reversal of movement #${original.publicId}`,
        createdBy: userId,
        auditMetadata
      });
      await reversalMovement.save({ session });

      // Link original movement to reversal
      original.status = StockMovementStatus.REVERSED;
      original.reversedByMovementPublicId = reversalMovement.publicId;
      await original.save({ session });

      await AuditService.record({
        eventType: 'INVENTORY.MOVEMENT_REVERSED',
        actor: { userId },
        target: {
          businessId: businessPublicId,
          entityType: 'StockMovement',
          entityId: original.publicId
        },
        details: {
          reversedBy: reversalMovement.publicId,
          reason: reversalReason
        },
        status: 'SUCCESS'
      });

      return {
        reversalMovement: reversalMovement.toPublic(product.name, product.sku, location?.name),
        stockItem: stockItem.toPublic(
          product.name,
          product.sku,
          location?.name ?? '',
          product.lowStockThreshold
        )
      };
    });
  }

  // ==========================================
  // Stock Movements Ledger & Reports
  // ==========================================

  public static async listMovements(
    businessPublicId: string,
    options: {
      productId?: string;
      locationId?: string;
      movementType?: StockMovementType;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ movements: StockMovementPublic[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { businessPublicId };
    if (options.productId) filter.productPublicId = options.productId;
    if (options.locationId) filter.locationPublicId = options.locationId;
    if (options.movementType) filter.movementType = options.movementType;

    const [movements, total] = await Promise.all([
      StockMovementModel.find(filter)
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StockMovementModel.countDocuments(filter)
    ]);

    const productIds = movements.map((m) => m.productPublicId);
    const locationIds = movements.map((m) => m.locationPublicId);

    const [products, locations] = await Promise.all([
      ProductModel.find({ businessPublicId, publicId: { $in: productIds } }),
      StockLocationModel.find({ businessPublicId, publicId: { $in: locationIds } })
    ]);

    const prodMap = new Map<string, { name: string; sku: string }>();
    for (const p of products) {
      prodMap.set(p.publicId, { name: p.name, sku: p.sku });
    }

    const locMap = new Map<string, string>();
    for (const l of locations) {
      locMap.set(l.publicId, l.name);
    }

    const result = movements.map((m) => {
      const p = prodMap.get(m.productPublicId);
      const lName = locMap.get(m.locationPublicId);
      return m.toPublic(p?.name, p?.sku, lName);
    });

    return { movements: result, total, page, limit };
  }

  public static async listStockItems(
    businessPublicId: string,
    options: {
      locationId?: string;
      lowStockOnly?: boolean;
      outOfStockOnly?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ items: StockItemPublic[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { businessPublicId };
    if (options.locationId) filter.locationPublicId = options.locationId;
    if (options.outOfStockOnly) {
      filter.currentQuantity = { $lte: 0 };
    }

    const [items, total] = await Promise.all([
      StockItemModel.find(filter).skip(skip).limit(limit),
      StockItemModel.countDocuments(filter)
    ]);

    const productIds = items.map((i) => i.productPublicId);
    const locationIds = items.map((i) => i.locationPublicId);

    const [products, locations] = await Promise.all([
      ProductModel.find({ businessPublicId, publicId: { $in: productIds } }),
      StockLocationModel.find({ businessPublicId, publicId: { $in: locationIds } })
    ]);

    const prodMap = new Map<string, IProductDocument>();
    for (const p of products) {
      prodMap.set(p.publicId, p);
    }

    const locMap = new Map<string, string>();
    for (const l of locations) {
      locMap.set(l.publicId, l.name);
    }

    let publicItems = items.map((item) => {
      const p = prodMap.get(item.productPublicId);
      const lName = locMap.get(item.locationPublicId) ?? 'Main Store';
      return item.toPublic(
        p?.name ?? 'Unknown Product',
        p?.sku ?? 'N/A',
        lName,
        p?.lowStockThreshold ?? 5
      );
    });

    if (options.lowStockOnly) {
      publicItems = publicItems.filter((i) => i.isLowStock);
    }

    return { items: publicItems, total, page, limit };
  }

  // ==========================================
  // Inventory Summary & GL Reconciliation
  // ==========================================

  public static async getInventorySummary(
    businessPublicId: string
  ): Promise<InventorySummaryPublic> {
    const [totalProducts, activeProducts, stockItems, invAccount] = await Promise.all([
      ProductModel.countDocuments({
        businessPublicId,
        status: { $ne: ProductStatus.ARCHIVED }
      }),
      ProductModel.countDocuments({
        businessPublicId,
        status: ProductStatus.ACTIVE
      }),
      StockItemModel.find({ businessPublicId }),
      AccountModel.findOne({ businessPublicId, accountCode: '1200' })
    ]);

    let totalStockValueMinor = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    // Fetch products to check individual thresholds
    const productIds = stockItems.map((s) => s.productPublicId);
    const products = await ProductModel.find({
      businessPublicId,
      publicId: { $in: productIds },
      status: ProductStatus.ACTIVE
    });

    const thresholdMap = new Map<string, number>();
    for (const p of products) {
      thresholdMap.set(p.publicId, p.lowStockThreshold);
    }

    for (const item of stockItems) {
      totalStockValueMinor += item.totalValueMinor;
      const threshold = thresholdMap.get(item.productPublicId) ?? 5;
      if (item.currentQuantity <= 0) {
        outOfStockCount++;
      } else if (item.currentQuantity <= threshold) {
        lowStockCount++;
      }
    }

    let ledgerInventoryAssetMinor = 0;
    if (invAccount) {
      const bal = await AccountingService.getAccountBalance(businessPublicId, invAccount.publicId);
      ledgerInventoryAssetMinor = bal.netBalance;
    }

    const isReconciled = totalStockValueMinor === ledgerInventoryAssetMinor;

    return {
      totalProducts,
      activeProducts,
      lowStockCount,
      outOfStockCount,
      totalStockValueMinor,
      ledgerInventoryAssetMinor,
      isReconciled
    };
  }

  /**
   * Recalculates stock quantities and valuations directly from movement history.
   * Proves authoritative projection agreement with raw movements.
   */
  public static async recalculateStockFromMovements(
    businessPublicId: string,
    productPublicId: string,
    locationPublicId: string
  ): Promise<{ calculatedQuantity: number; calculatedValueMinor: number }> {
    const movements = await StockMovementModel.find({
      businessPublicId,
      productPublicId,
      locationPublicId,
      status: StockMovementStatus.POSTED
    }).sort({ transactionDate: 1, createdAt: 1 });

    let qty = 0;
    let val = 0;

    for (const m of movements) {
      if (m.quantityIn > 0) {
        qty += m.quantityIn;
        val += m.totalCostMinor;
      }
      if (m.quantityOut > 0) {
        qty -= m.quantityOut;
        val = Math.max(0, val - m.totalCostMinor);
      }
    }

    return {
      calculatedQuantity: Math.round(qty * 1000) / 1000,
      calculatedValueMinor: val
    };
  }
}
