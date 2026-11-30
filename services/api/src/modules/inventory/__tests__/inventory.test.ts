import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { AccountingService } from '../../accounting/accounting.service';
import { InventoryService } from '../inventory.service';
import { ProductModel } from '../product.model';
import { ProductCategoryModel } from '../product-category.model';
import { StockLocationModel } from '../stock-location.model';
import { StockMovementModel } from '../stock-movement.model';
import { StockItemModel } from '../stock-item.model';
import { AccountModel } from '../../accounting/account.model';
import { JournalEntryModel } from '../../accounting/journal-entry.model';
import { UserModel } from '../../auth/user.model';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import { UnitEngine } from '../units';
import {
  ProductStatus,
  StockMovementType,
  BusinessRole,
  ApiResponse,
  ProductPublic,
  StockMovementPublic,
  InventorySummaryPublic
} from '@techytally/contracts';

describe('Inventory & Stock Management Backend Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

  let cashierTokenA = '';
  let cashierUserAId = '';

  let ownerTokenB = '';
  let ownerUserBId = '';
  let businessBId = '';

  const cleanupUserIds: string[] = [];
  const cleanupBusinessIds: string[] = [];

  before(async () => {
    await connectDatabase();
    await connectRedis();

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (typeof addr === 'object' && addr !== null) {
          baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
        }
        resolve();
      });
    });

    const rand = Math.floor(Math.random() * 899999 + 100000);

    // 1. Setup Business A (Owner)
    const regA = await AuthService.register(
      {
        fullName: 'Owner Inventory A',
        email: `inv_owner_a_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerTokenA = regA.accessToken;
    ownerUserAId = regA.user.id;
    cleanupUserIds.push(ownerUserAId);

    const userADoc = await UserModel.findOne({ publicId: ownerUserAId });
    const bizA = await BusinessService.createBusiness(
      {
        name: 'Inventory Grocery Store A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Mirpur, Dhaka, Bangladesh'
      },
      userADoc!
    );
    businessAId = bizA.business.id;
    cleanupBusinessIds.push(businessAId);

    // Cashier in Business A
    const regCashier = await AuthService.register(
      {
        fullName: 'Cashier Inventory A',
        email: `cashier_inv_a_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    cashierTokenA = regCashier.accessToken;
    cashierUserAId = regCashier.user.id;
    cleanupUserIds.push(cashierUserAId);

    const cashierDoc = await UserModel.findOne({ publicId: cashierUserAId });
    const bizDocA = await BusinessModel.findOne({ publicId: businessAId });

    await BusinessMembershipModel.create({
      businessId: bizDocA!._id,
      businessPublicId: businessAId,
      userId: cashierDoc!._id,
      userPublicId: cashierUserAId,
      role: BusinessRole.CASHIER
    });

    // 2. Setup Business B (Isolated Tenant)
    const regB = await AuthService.register(
      {
        fullName: 'Owner Inventory B',
        email: `inv_owner_b_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'en'
      },
      {}
    );
    ownerTokenB = regB.accessToken;
    ownerUserBId = regB.user.id;
    cleanupUserIds.push(ownerUserBId);

    const userBDoc = await UserModel.findOne({ publicId: ownerUserBId });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'Inventory Store B',
        businessType: 'WHOLESALE',
        currency: 'BDT',
        address: 'Chittagong, Bangladesh'
      },
      userBDoc!
    );
    businessBId = bizB.business.id;
    cleanupBusinessIds.push(businessBId);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    // Clean up test data
    await ProductModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await ProductCategoryModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await StockLocationModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await StockMovementModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await StockItemModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await AccountModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await JournalEntryModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await BusinessMembershipModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await BusinessModel.deleteMany({ publicId: { $in: cleanupBusinessIds } });
    await UserModel.deleteMany({ publicId: { $in: cleanupUserIds } });

    await disconnectRedis();
    await disconnectDatabase();
  });

  // ==========================================
  // Test Suite 1: Canonical Provisioning & Unit Engine
  // ==========================================
  describe('1. Canonical Provisioning & Unit Conversion Engine', () => {
    it('provisions canonical accounts including Inventory (1200) and Equity (3900)', async () => {
      await AccountingService.provisionDefaultAccounts(businessAId);

      const invAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1200' });
      assert.ok(invAcc, 'Inventory Asset (1200) must exist');
      assert.strictEqual(invAcc.accountType, 'ASSET');
      assert.strictEqual(invAcc.normalBalance, 'DEBIT');

      const eqAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3900' });
      assert.ok(eqAcc, 'Opening Balance Equity (3900) must exist');
      assert.strictEqual(eqAcc.accountType, 'EQUITY');

      const expAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '6000' });
      assert.ok(expAcc, 'Operating Expenses (6000) must exist');
    });

    it('provisions default product categories idempotently', async () => {
      await InventoryService.ensureDefaultCategories(businessAId);
      const cats = await ProductCategoryModel.find({ businessPublicId: businessAId });
      assert.ok(cats.length >= 7, 'Should provision at least 7 default categories');
      const grocery = cats.find((c) => c.name === 'Grocery');
      assert.ok(grocery, 'Grocery category must be provisioned');
    });

    it('converts units within same family with exact precision (KG <-> GRAM)', () => {
      const grams = UnitEngine.convertQuantity(2.5, 'KILOGRAM', 'GRAM');
      assert.strictEqual(grams, 2500);

      const kg = UnitEngine.convertQuantity(1500, 'GRAM', 'KG');
      assert.strictEqual(kg, 1.5);

      const ml = UnitEngine.convertQuantity(1.25, 'LITER', 'ML');
      assert.strictEqual(ml, 1250);
    });

    it('blocks incompatible unit conversions (KG to LITER, KG to PIECE)', () => {
      assert.throws(() => {
        UnitEngine.convertQuantity(10, 'KG', 'LITER');
      }, /Incompatible unit conversion/);

      assert.throws(() => {
        UnitEngine.convertQuantity(5, 'KG', 'PIECE');
      }, /Incompatible unit conversion/);
    });

    it('blocks package conversion without configured package factor', () => {
      assert.throws(() => {
        UnitEngine.convertQuantity(2, 'BOX', 'PIECE');
      }, /Cannot convert packages or boxes.*without a configured conversion factor/);

      // With configured factor (e.g. 12 pieces per box)
      const pieces = UnitEngine.convertQuantity(2, 'BOX', 'PIECE', 12);
      assert.strictEqual(pieces, 24);
    });

    it('enforces maximum 3 decimal places precision for quantities', () => {
      assert.doesNotThrow(() => {
        UnitEngine.assertValidQuantity(10.125, 'quantity');
      });

      assert.throws(() => {
        UnitEngine.assertValidQuantity(10.12345, 'quantity');
      }, /cannot exceed 3 decimal places/);
    });
  });

  // ==========================================
  // Test Suite 2: Product Catalog & CRUD
  // ==========================================
  describe('2. Product Catalog Management & Validations', () => {
    let createdProductId = '';

    it('creates a product with English and Bengali names via REST API', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          name: 'Miniket Rice',
          nameBn: 'মিনিকেট চাল',
          sku: 'RICE-001',
          barcode: '8941234567890',
          unit: 'KILOGRAM',
          purchasePriceMinor: 5000, // ৳50.00
          sellingPriceMinor: 6500, // ৳65.00
          trackInventory: true,
          lowStockThreshold: 10
        })
      });

      const body = (await res.json()) as ApiResponse<ProductPublic>;
      assert.strictEqual(res.status, 201);
      assert.strictEqual(body.success, true);
      assert.ok(body.data?.id);
      assert.strictEqual(body.data?.sku, 'RICE-001');
      assert.strictEqual(body.data?.name, 'Miniket Rice');
      assert.strictEqual(body.data?.nameBn, 'মিনিকেট চাল');
      assert.strictEqual(body.data?.unit, 'KILOGRAM');
      createdProductId = body.data!.id;
    });

    it('rejects duplicate SKU in the same business', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          name: 'Duplicate Rice',
          sku: 'RICE-001',
          unit: 'KG',
          purchasePriceMinor: 4000
        })
      });

      assert.strictEqual(res.status, 500); // or 400 depending on error middleware
      const err = (await res.json()) as any;
      assert.ok(err.error?.message.includes('already exists in this business'));
    });

    it('allows same SKU in a different business tenant (Tenant Scoping)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessBId}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenB}`
        },
        body: JSON.stringify({
          name: 'Business B Rice',
          sku: 'RICE-001',
          unit: 'KG',
          purchasePriceMinor: 4800
        })
      });

      assert.strictEqual(res.status, 201);
    });

    it('retrieves product by ID with stock projection and valuation', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products/${createdProductId}`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      const body = (await res.json()) as ApiResponse<ProductPublic>;
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data?.sku, 'RICE-001');
      assert.strictEqual(body.data?.currentStockQuantity, 0); // No stock yet
      assert.strictEqual(body.data?.stockValuationMinor, 0);
    });

    it('searches and lists products with filters', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products?search=মিনিকেট`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      const body = (await res.json()) as ApiResponse<{ products: ProductPublic[]; total: number }>;
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data?.total, 1);
      assert.strictEqual(body.data?.products[0]?.sku, 'RICE-001');
    });

    it('updates product fields', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products/${createdProductId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          sellingPriceMinor: 6800 // ৳68.00
        })
      });

      const body = (await res.json()) as ApiResponse<ProductPublic>;
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data?.sellingPriceMinor, 6800);
    });
  });

  // ==========================================
  // Test Suite 3: Financial Acceptance Scenario (Section 18)
  // ==========================================
  describe('3. Financial Acceptance Scenario (Section 18)', () => {
    let riceProduct: ProductPublic;
    let openingMovement: StockMovementPublic;
    let adjustmentMovement: StockMovementPublic;

    it('Step 1: Creates product Rice (SKU: RICE-ACCEPTANCE)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          name: 'Rice',
          nameBn: 'চাল',
          sku: 'RICE-ACCEPTANCE',
          unit: 'KILOGRAM',
          purchasePriceMinor: 5000, // ৳50.00
          sellingPriceMinor: 6500,
          trackInventory: true,
          lowStockThreshold: 15
        })
      });

      const body = (await res.json()) as ApiResponse<ProductPublic>;
      assert.strictEqual(res.status, 201);
      riceProduct = body.data!;
    });

    it('Step 2: Records Opening Stock of 100 kg @ ৳50/kg = ৳5,000 (500,000 poisha)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProduct.id,
          quantity: 100,
          unit: 'KG',
          unitCostMinor: 5000, // ৳50.00 per kg
          description: 'Initial migration stock for Rice'
        })
      });

      const body = (await res.json()) as ApiResponse<{ movement: StockMovementPublic }>;
      assert.strictEqual(res.status, 201);
      assert.strictEqual(body.success, true);
      openingMovement = body.data!.movement;

      assert.strictEqual(openingMovement.quantityIn, 100);
      assert.strictEqual(openingMovement.quantityOut, 0);
      assert.strictEqual(openingMovement.totalCostMinor, 500000); // ৳5,000.00
      assert.ok(openingMovement.journalPublicId, 'Must have linked journal entry');

      // Verify General Ledger Journal Entry
      const journal = await JournalEntryModel.findOne({ publicId: openingMovement.journalPublicId });
      assert.ok(journal, 'Journal entry must be posted in database');
      assert.strictEqual(journal.totalDebit, 500000);
      assert.strictEqual(journal.totalCredit, 500000);

      // Verify Accounts: DR Inventory (1200) ৳5,000, CR Opening Balance Equity (3900) ৳5,000
      const invLine = journal.lines.find((l) => l.debitAmount === 500000);
      assert.ok(invLine, 'Inventory Asset must be debited ৳5,000');
      const eqLine = journal.lines.find((l) => l.creditAmount === 500000);
      assert.ok(eqLine, 'Opening Balance Equity must be credited ৳5,000');

      // Verify Product Stock Projection
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProduct.id
      });
      assert.ok(stockItem);
      assert.strictEqual(stockItem.currentQuantity, 100);
      assert.strictEqual(stockItem.totalValueMinor, 500000);
      assert.strictEqual(stockItem.averageCostMinor, 5000);
    });

    it('Step 3: Records authorized stock adjustment out: 10 kg damaged', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/adjustments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProduct.id,
          movementType: StockMovementType.STOCK_ADJUSTMENT_OUT,
          quantity: 10,
          unit: 'KG',
          reason: '10 kg damaged due to rain water'
        })
      });

      const body = (await res.json()) as ApiResponse<{ movement: StockMovementPublic }>;
      assert.strictEqual(res.status, 201);
      adjustmentMovement = body.data!.movement;

      assert.strictEqual(adjustmentMovement.quantityIn, 0);
      assert.strictEqual(adjustmentMovement.quantityOut, 10);
      // Proportional WAC valuation: 10 kg @ ৳50.00 = ৳500.00 (50,000 poisha)
      assert.strictEqual(adjustmentMovement.totalCostMinor, 50000);
      assert.ok(adjustmentMovement.journalPublicId, 'Must have linked journal entry');

      // Verify General Ledger Journal Entry: DR Operating Expenses (6000) ৳500, CR Inventory (1200) ৳500
      const journal = await JournalEntryModel.findOne({ publicId: adjustmentMovement.journalPublicId });
      assert.ok(journal);
      assert.strictEqual(journal.totalDebit, 50000);
      assert.strictEqual(journal.totalCredit, 50000);

      const expLine = journal.lines.find((l) => l.debitAmount === 50000);
      assert.ok(expLine, 'Operating Expenses / Loss must be debited ৳500');
      const invLine = journal.lines.find((l) => l.creditAmount === 50000);
      assert.ok(invLine, 'Inventory Asset must be credited ৳500');
    });

    it('Step 4: Verifies Remaining Quantity = 90 kg and Valuation = ৳4,500', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products/${riceProduct.id}`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      const body = (await res.json()) as ApiResponse<ProductPublic>;
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data?.currentStockQuantity, 90, 'Remaining quantity must be exactly 90 kg');
      assert.strictEqual(body.data?.stockValuationMinor, 450000, 'Remaining stock value must be exactly ৳4,500.00');

      // Verify Projection item directly
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProduct.id
      });
      assert.strictEqual(stockItem?.currentQuantity, 90);
      assert.strictEqual(stockItem?.totalValueMinor, 450000);
      assert.strictEqual(stockItem?.averageCostMinor, 5000); // ৳50.00 per kg
    });

    it('Step 5: Verifies General Ledger Inventory Asset (1200) reconciles with stock valuation', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/summary`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      const body = (await res.json()) as ApiResponse<InventorySummaryPublic>;
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data?.totalStockValueMinor, 450000);
      assert.strictEqual(body.data?.ledgerInventoryAssetMinor, 450000);
      assert.strictEqual(body.data?.isReconciled, true, 'Stock valuation must match GL Account 1200 balance');
    });

    it('Step 6: Verifies Trial Balance is completely balanced', async () => {
      const tb = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(tb.isBalanced, true, 'Trial balance must be completely balanced');
      assert.strictEqual(tb.totalDebit, tb.totalCredit);
    });

    it('Step 7: Proves projection agreement with raw movement history', async () => {
      const defaultLoc = await StockLocationModel.findOne({ businessPublicId: businessAId, isDefault: true });
      const audit = await InventoryService.recalculateStockFromMovements(
        businessAId,
        riceProduct.id,
        defaultLoc!.publicId
      );

      assert.strictEqual(audit.calculatedQuantity, 90);
      assert.strictEqual(audit.calculatedValueMinor, 450000);
    });
  });

  // ==========================================
  // Test Suite 4: Edge Cases & Concurrency Guards
  // ==========================================
  describe('4. Edge Cases, Guards & Compensating Reversals', () => {
    let riceProduct: ProductPublic;
    let adjustmentOutMovementId = '';

    before(async () => {
      const p = await ProductModel.findOne({ businessPublicId: businessAId, sku: 'RICE-ACCEPTANCE' });
      riceProduct = p!.toPublic();
      const m = await StockMovementModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProduct.id,
        movementType: StockMovementType.STOCK_ADJUSTMENT_OUT
      });
      adjustmentOutMovementId = m!.publicId;
    });

    it('A. Blocks duplicate opening stock request without idempotency', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProduct.id,
          quantity: 50,
          unit: 'KG',
          unitCostMinor: 5000
        })
      });

      assert.strictEqual(res.status, 500);
      const err = (await res.json()) as any;
      assert.ok(err.error?.message.includes('DUPLICATE_OPENING_STOCK'));
    });

    it('B. Handles idempotent opening stock request returning existing record without duplicating', async () => {
      // Create product with unique idempotency key
      const testSku = 'IDEM-TEST-001';
      const pRes = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({ name: 'Idem Test', sku: testSku, unit: 'PIECE' })
      });
      const pBody = (await pRes.json()) as ApiResponse<ProductPublic>;

      const idemKey = 'idem_key_opening_test_123';
      const open1 = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`,
          'Idempotency-Key': idemKey
        },
        body: JSON.stringify({
          productPublicId: pBody.data!.id,
          quantity: 20,
          unit: 'PIECE',
          unitCostMinor: 1000
        })
      });
      assert.strictEqual(open1.status, 201);
      const open1Body = (await open1.json()) as any;

      // Retry with same idempotency key
      const open2 = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`,
          'Idempotency-Key': idemKey
        },
        body: JSON.stringify({
          productPublicId: pBody.data!.id,
          quantity: 20,
          unit: 'PIECE',
          unitCostMinor: 1000
        })
      });
      assert.strictEqual(open2.status, 201);
      const open2Body = (await open2.json()) as any;

      assert.strictEqual(open1Body.data.movement.id, open2Body.data.movement.id);

      // Verify stock was not doubled
      const stock = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: pBody.data!.id
      });
      assert.strictEqual(stock?.currentQuantity, 20);
    });

    it('C. Rejects stock deduction exceeding stock on hand (Negative Stock Prevention)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/adjustments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProduct.id,
          movementType: StockMovementType.STOCK_ADJUSTMENT_OUT,
          quantity: 95, // only 90 available!
          unit: 'KG',
          reason: 'Excessive deduction'
        })
      });

      assert.strictEqual(res.status, 500);
      const err = (await res.json()) as any;
      assert.ok(err.error?.message.includes('INSUFFICIENT_STOCK'));
    });

    it('D. Rejects invalid non-positive or negative quantities', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/adjustments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProduct.id,
          movementType: StockMovementType.STOCK_ADJUSTMENT_OUT,
          quantity: -5,
          unit: 'KG',
          reason: 'Negative quantity'
        })
      });

      assert.strictEqual(res.status, 500);
    });

    it('E. Multi-tenant isolation: Business B cannot view or adjust Business A products', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessBId}/products/${riceProduct.id}`, {
        headers: { Authorization: `Bearer ${ownerTokenB}` }
      });
      assert.strictEqual(res.status, 500); // 404/not found within tenant scope
    });

    it('F. RBAC enforcement: Cashier cannot record stock adjustment or view valuation', async () => {
      // Cashier attempting stock adjustment (requires INVENTORY_ADJUST)
      const resAdj = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/adjustments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProduct.id,
          movementType: StockMovementType.STOCK_ADJUSTMENT_OUT,
          quantity: 1,
          unit: 'KG',
          reason: 'Unauthorized cashier adjustment'
        })
      });
      assert.strictEqual(resAdj.status, 403, 'Cashier must be forbidden from adjusting stock');

      // Cashier attempting valuation breakdown (requires INVENTORY_VALUATION)
      const resVal = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/valuation`, {
        headers: { Authorization: `Bearer ${cashierTokenA}` }
      });
      assert.strictEqual(resVal.status, 403, 'Cashier must be forbidden from viewing valuation');

      // Cashier CAN read products (has INVENTORY_READ)
      const resRead = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        headers: { Authorization: `Bearer ${cashierTokenA}` }
      });
      assert.strictEqual(resRead.status, 200, 'Cashier can view product catalog');
    });

    it('G. Compensating Reversal of stock adjustment restores stock and balances GL', async () => {
      const res = await fetch(
        `${baseUrl}/businesses/${businessAId}/inventory/movements/${adjustmentOutMovementId}/reverse`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ownerTokenA}`
          },
          body: JSON.stringify({
            reversalReason: 'Discovered that 10 kg rice was not actually damaged'
          })
        }
      );

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as ApiResponse<{ reversalMovement: StockMovementPublic }>;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data?.reversalMovement.movementType, StockMovementType.REVERSAL);

      // Verify stock returned to 100 kg and ৳5,000 value
      const stock = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProduct.id
      });
      assert.strictEqual(stock?.currentQuantity, 100);
      assert.strictEqual(stock?.totalValueMinor, 500000);

      // Verify GL Account 1200 matches total stock value across products
      const invAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1200' });
      const bal = await AccountingService.getAccountBalance(businessAId, invAcc!.publicId);
      const summary = await InventoryService.getInventorySummary(businessAId);
      assert.strictEqual(summary.isReconciled, true, 'General ledger must reconcile with inventory valuation');
      assert.strictEqual(bal.netBalance, summary.totalStockValueMinor);
      assert.strictEqual(bal.netBalance, 520000); // ৳5,000 (Rice) + ৳200 (Idem test)
    });

    it('H. Preserves history: Blocks deletion of product with historical movements', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products/${riceProduct.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      assert.strictEqual(res.status, 500);
      const err = (await res.json()) as any;
      assert.ok(err.error?.message.includes('historical stock movement(s)'));
    });

    it('I. Safe archiving: Product can be archived safely', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products/${riceProduct.id}/archive`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as ApiResponse<ProductPublic>;
      assert.strictEqual(body.data?.status, ProductStatus.ARCHIVED);

      // Archived product excluded from normal product list
      const listRes = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      const listBody = (await listRes.json()) as ApiResponse<{ products: ProductPublic[] }>;
      const found = listBody.data?.products.find((p) => p.id === riceProduct.id);
      assert.strictEqual(found, undefined, 'Archived product should be excluded from default active list');
    });
  });
});
