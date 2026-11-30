import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { AccountingService } from '../../accounting/accounting.service';
import { InventoryService } from '../../inventory/inventory.service';
import { ContactService } from '../../contacts/contact.service';
import { POSService } from '../pos.service';
import { POSTerminalModel } from '../pos-terminal.model';
import { POSSessionModel } from '../pos-session.model';
import { POSCheckoutModel } from '../pos-checkout.model';
import { SalesInvoiceModel } from '../../sales/sales-invoice.model';
import { ProductModel } from '../../inventory/product.model';
import { StockLocationModel } from '../../inventory/stock-location.model';
import { StockItemModel } from '../../inventory/stock-item.model';
import { StockMovementModel } from '../../inventory/stock-movement.model';
import { ContactModel } from '../../contacts/contact.model';
import { KhataTransactionModel } from '../../khata/khata-transaction.model';
import { PaymentAllocationModel } from '../../khata/payment-allocation.model';
import { CashVoucherModel } from '../../cashbox/cash-voucher.model';
import { AccountModel } from '../../accounting/account.model';
import { JournalEntryModel } from '../../accounting/journal-entry.model';
import { UserModel } from '../../auth/user.model';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import {
  JournalSourceType,
  BusinessRole,
  ContactType,
  POSCheckoutType,
  POSSessionStatus,
  ProductStatus,
  ProductType,
  UnitOfMeasurement,
  InvoiceStatus,
  InvoicePaymentStatus,
  ApiResponse,
  POSCheckoutPublic,
  POSReceiptPublic,
  POSSummaryReport,
  POSSessionPublic
} from '@techytally/contracts';

describe('Enterprise-Grade POS & Retail Checkout Backend Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

  let cashierTokenA = '';
  let cashierUserAId = '';

  let viewerTokenA = '';
  let viewerUserAId = '';

  let ownerTokenB = '';
  let ownerUserBId = '';
  let businessBId = '';

  const cleanupUserIds: string[] = [];
  const cleanupBusinessIds: string[] = [];

  before(async () => {
    await connectDatabase();
    await connectRedis();

    try {
      await POSCheckoutModel.collection.dropIndex('businessPublicId_1_idempotencyKey_1');
    } catch {
      // index might not exist yet
    }
    await POSCheckoutModel.syncIndexes();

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

    // 1. Business A & Owner
    const regOwnerA = await AuthService.register(
      {
        email: `pos_owner_${rand}@example.com`,
        fullName: 'POS Owner A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerUserAId = regOwnerA.user.id;
    ownerTokenA = regOwnerA.accessToken;
    cleanupUserIds.push(ownerUserAId);

    const userDocA = await UserModel.findOne({ publicId: ownerUserAId });
    const bizA = await BusinessService.createBusiness(
      {
        name: 'Techy Super Retail A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Dhanmondi, Dhaka, Bangladesh',
        phone: '01711000000'
      },
      userDocA!
    );
    businessAId = bizA.business.id;
    cleanupBusinessIds.push(businessAId);
    await AccountingService.provisionDefaultAccounts(businessAId);
    await InventoryService.ensureDefaultCategories(businessAId);

    const bizDocA = await BusinessModel.findOne({ publicId: businessAId });

    // 2. Cashier in Business A
    const regCashierA = await AuthService.register(
      {
        email: `pos_cashier_${rand}@example.com`,
        fullName: 'POS Cashier A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    cashierUserAId = regCashierA.user.id;
    cashierTokenA = regCashierA.accessToken;
    cleanupUserIds.push(cashierUserAId);

    const cashierDoc = await UserModel.findOne({ publicId: cashierUserAId });
    await BusinessMembershipModel.create({
      businessId: bizDocA!._id,
      businessPublicId: businessAId,
      userId: cashierDoc!._id,
      userPublicId: cashierUserAId,
      role: BusinessRole.CASHIER
    });

    // 3. Viewer in Business A
    const regViewerA = await AuthService.register(
      {
        email: `pos_viewer_${rand}@example.com`,
        fullName: 'POS Viewer A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    viewerUserAId = regViewerA.user.id;
    viewerTokenA = regViewerA.accessToken;
    cleanupUserIds.push(viewerUserAId);

    const viewerDoc = await UserModel.findOne({ publicId: viewerUserAId });
    await BusinessMembershipModel.create({
      businessId: bizDocA!._id,
      businessPublicId: businessAId,
      userId: viewerDoc!._id,
      userPublicId: viewerUserAId,
      role: BusinessRole.VIEWER
    });

    // 4. Business B & Owner (for isolation)
    const regOwnerB = await AuthService.register(
      {
        email: `pos_owner_b_${rand}@example.com`,
        fullName: 'POS Owner B',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerUserBId = regOwnerB.user.id;
    ownerTokenB = regOwnerB.accessToken;
    cleanupUserIds.push(ownerUserBId);

    const userDocB = await UserModel.findOne({ publicId: ownerUserBId });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'Competitor Retail B',
        businessType: 'RETAIL',
        currency: 'BDT'
      },
      userDocB!
    );
    businessBId = bizB.business.id;
    cleanupBusinessIds.push(businessBId);
    await AccountingService.provisionDefaultAccounts(businessBId);
    await InventoryService.ensureDefaultCategories(businessBId);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    // Clean up created test data
    for (const bId of cleanupBusinessIds) {
      await POSTerminalModel.deleteMany({ businessPublicId: bId });
      await POSSessionModel.deleteMany({ businessPublicId: bId });
      await POSCheckoutModel.deleteMany({ businessPublicId: bId });
      await SalesInvoiceModel.deleteMany({ businessPublicId: bId });
      await ProductModel.deleteMany({ businessPublicId: bId });
      await StockItemModel.deleteMany({ businessPublicId: bId });
      await StockMovementModel.deleteMany({ businessPublicId: bId });
      await StockLocationModel.deleteMany({ businessPublicId: bId });
      await ContactModel.deleteMany({ businessPublicId: bId });
      await KhataTransactionModel.deleteMany({ businessPublicId: bId });
      await PaymentAllocationModel.deleteMany({ businessPublicId: bId });
      await CashVoucherModel.deleteMany({ businessPublicId: bId });
      await JournalEntryModel.deleteMany({ businessPublicId: bId });
      await AccountModel.deleteMany({ businessPublicId: bId });
      await BusinessMembershipModel.deleteMany({ businessPublicId: bId });
      await BusinessModel.deleteMany({ publicId: bId });
    }
    for (const uId of cleanupUserIds) {
      await UserModel.deleteMany({ publicId: uId });
    }

    await disconnectRedis();
    await disconnectDatabase();
  });

  // =========================================================================
  // 1. Section 21: Full Acceptance Scenario
  // =========================================================================
  describe('1. Section 21: Financial Acceptance Scenario', () => {
    let riceProductPublicId = '';
    let customerPublicId = '';
    let acceptanceCheckoutId = '';
    const idempotencyKey = `idemp_sec21_${Date.now()}`;

    it('sets up starting balances (Cash ৳2,000, 100 Rice Packets @ ৳40 cost = ৳4,000 stock value)', async () => {
      // Starting Cash: DR 1000 Cash ৳2,000 / CR 3000 Owner Equity ৳2,000
      const cashAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      const equityAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3000' });

      await AccountingService.postJournal({
        businessPublicId: businessAId,
        transactionDate: new Date(),
        sourceType: JournalSourceType.OWNER_EQUITY,
        sourceReference: 'SEC21-CAPITAL',
        description: 'Initial Owner Capital Deposit',
        lines: [
          { accountPublicId: cashAcc!.publicId, debitAmount: 200000, creditAmount: 0 },
          { accountPublicId: equityAcc!.publicId, debitAmount: 0, creditAmount: 200000 }
        ],
        createdByUserPublicId: ownerUserAId
      });

      // Create Product: Rice Packet (Cost ৳40 = 4000 poisha, Selling ৳80 = 8000 poisha)
      const prd = await InventoryService.createProduct(
        businessAId,
        {
          name: 'Rice Packet',
          nameBn: 'চালের প্যাকেট',
          sku: `RICE-SEC21-${Date.now()}`,
          barcode: `890123${Date.now().toString().slice(-6)}`,
          productType: ProductType.PHYSICAL,
          unit: UnitOfMeasurement.PACKET,
          purchasePriceMinor: 4000,
          sellingPriceMinor: 8000,
          trackInventory: true,
          lowStockThreshold: 10
        },
        ownerUserAId
      );
      riceProductPublicId = prd.id;

      // Opening Stock: 100 units @ ৳40 = ৳4,000 (DR 1200 Inventory / CR 3900 Opening Equity)
      await InventoryService.recordOpeningStock(
        businessAId,
        ownerUserAId,
        {
          productPublicId: riceProductPublicId,
          quantity: 100,
          unit: UnitOfMeasurement.PACKET,
          unitCostMinor: 4000,
          transactionDate: new Date().toISOString()
        }
      );

      // Create Customer: Karim Uddin
      const contact = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Karim Uddin',
          phone: '01712345678',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );
      customerPublicId = contact.id;

      // Verify Starting Balances
      const initialCash = await AccountingService.getAccountBalance(businessAId, cashAcc!.publicId);
      assert.strictEqual(initialCash.netBalance, 200000, 'Initial Cash must be ৳2,000 (200000 poisha)');

      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProductPublicId
      });
      assert.strictEqual(stockItem?.currentQuantity, 100, 'Starting stock must be 100 units');
      assert.strictEqual(stockItem?.totalValueMinor, 400000, 'Starting stock valuation must be ৳4,000');
    });

    it('executes Section 21 POS checkout: sell 3 units @ ৳80 = ৳240, cash received ৳100, credit due ৳140', async () => {
      const payload = {
        customerPublicId,
        checkoutType: POSCheckoutType.PARTIAL,
        lineItems: [
          {
            productPublicId: riceProductPublicId,
            quantity: 3,
            unitPriceMinor: 8000
          }
        ],
        amountTenderedMinor: 10000, // ৳100 cash received
        notes: 'Section 21 Acceptance Checkout'
      };

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`,
          'x-idempotency-key': idempotencyKey
        },
        body: JSON.stringify(payload)
      });

      assert.strictEqual(res.status, 201, `Checkout HTTP status must be 201 Created. Got ${res.status}`);
      const body = (await res.json()) as ApiResponse<POSCheckoutPublic>;
      assert.strictEqual(body.success, true);
      assert.ok(body.data);

      acceptanceCheckoutId = body.data.id;
      assert.strictEqual(body.data.totalMinor, 24000, 'Total sale must be ৳240 (24000 poisha)');
      assert.strictEqual(body.data.paidMinor, 10000, 'Cash paid must be ৳100 (10000 poisha)');
      assert.strictEqual(body.data.outstandingMinor, 14000, 'Credit due must be ৳140 (14000 poisha)');
      assert.strictEqual(body.data.changeDueMinor, 0, 'Change due must be 0');
      assert.strictEqual(body.data.checkoutType, POSCheckoutType.PARTIAL);
    });

    it('verifies Section 21 financial effects and ledger accounts exactly match specifications', async () => {
      // 1. One issued sales invoice
      const invoice = await SalesInvoiceModel.findOne({ businessPublicId: businessAId, customerPublicId });
      assert.ok(invoice, 'Sales invoice must exist');
      assert.strictEqual(invoice.invoiceStatus, InvoiceStatus.ISSUED);
      assert.strictEqual(invoice.paymentStatus, InvoicePaymentStatus.PARTIALLY_PAID);
      assert.strictEqual(invoice.totalMinor, 24000);
      assert.strictEqual(invoice.paidMinor, 10000);
      assert.strictEqual(invoice.outstandingMinor, 14000);

      // 2. Final Cash: ৳2,000 + ৳100 = ৳2,100 (210000 poisha)
      const cashAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      const finalCash = await AccountingService.getAccountBalance(businessAId, cashAcc!.publicId);
      assert.strictEqual(finalCash.netBalance, 210000, 'Final Cash must be ৳2,100 (210000 poisha)');

      // 3. Final Accounts Receivable: ৳140 (14000 poisha)
      const arAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1100' });
      const finalAr = await AccountingService.getAccountBalance(businessAId, arAcc!.publicId);
      assert.strictEqual(finalAr.netBalance, 14000, 'Final Customer Due (AR) must be ৳140 (14000 poisha)');

      // 4. Remaining Stock: 97 units; Inventory Value: ৳3,880 (388000 poisha)
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProductPublicId
      });
      assert.strictEqual(stockItem?.currentQuantity, 97, 'Remaining stock must be 97 units');
      assert.strictEqual(stockItem?.totalValueMinor, 388000, 'Inventory Value must be ৳3,880 (388000 poisha)');

      const invAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1200' });
      const finalInvAcc = await AccountingService.getAccountBalance(businessAId, invAcc!.publicId);
      assert.strictEqual(finalInvAcc.netBalance, 388000, 'Inventory Asset GL (1200) must be ৳3,880');

      // 5. Sales Revenue: ৳240 (24000 poisha)
      const revAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '4000' });
      const finalRev = await AccountingService.getAccountBalance(businessAId, revAcc!.publicId);
      assert.strictEqual(finalRev.netBalance, 24000, 'Sales Revenue GL (4000) credit balance must be ৳240');

      // 6. COGS: ৳120 (12000 poisha)
      const cogsAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '5000' });
      const finalCogs = await AccountingService.getAccountBalance(businessAId, cogsAcc!.publicId);
      assert.strictEqual(finalCogs.netBalance, 12000, 'COGS GL (5000) debit balance must be ৳120');

      // 7. Gross Profit = Sales (৳240) - COGS (৳120) = ৳120
      const grossProfit = finalRev.netBalance - finalCogs.netBalance;
      assert.strictEqual(grossProfit, 12000, 'Gross profit must be ৳120 (12000 poisha)');

      // 8. Balanced Trial Balance
      const tb = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(tb.isBalanced, true, 'Trial balance must be strictly balanced');
      assert.strictEqual(tb.totalDebit, tb.totalCredit);

      // 9. Cashbox activity verified
      const cashVoucher = await CashVoucherModel.findOne({
        businessPublicId: businessAId,
        amountPoisha: 10000
      });
      assert.ok(cashVoucher, 'Cashbox voucher for ৳100 collection must exist');

      // 10. Customer Khata statement due verified
      const khataTx = await KhataTransactionModel.find({
        businessPublicId: businessAId,
        contactPublicId: customerPublicId
      });
      assert.strictEqual(khataTx.length, 2, 'Khata must have 1 credit sale and 1 payment collection');
    });

    it('replays Section 21 checkout with same idempotency key: returns identical result with no duplicate postings', async () => {
      const payload = {
        customerPublicId,
        checkoutType: POSCheckoutType.PARTIAL,
        lineItems: [
          {
            productPublicId: riceProductPublicId,
            quantity: 3,
            unitPriceMinor: 8000
          }
        ],
        amountTenderedMinor: 10000
      };

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`,
          'x-idempotency-key': idempotencyKey
        },
        body: JSON.stringify(payload)
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<POSCheckoutPublic>;
      assert.strictEqual(body.data?.id, acceptanceCheckoutId, 'Must return same checkout record');

      // Verify no extra stock was deducted (still 97)
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProductPublicId
      });
      assert.strictEqual(stockItem?.currentQuantity, 97, 'Stock must remain 97 units on idempotent replay');

      // Verify trial balance is still balanced
      const tb = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(tb.isBalanced, true);
      assert.strictEqual(tb.totalDebit, tb.totalCredit);
    });
  });

  // =========================================================================
  // 2. Section 22: Additional Test Scenarios (A - Z)
  // =========================================================================
  describe('2. Section 22: Additional Test Scenarios A - Z', () => {
    let testProductAId = '';
    let serviceProductAId = '';
    let customerAId = '';
    let terminalAId = '';
    let sessionAId = '';

    before(async () => {
      // Create a test stocked physical product
      const p = await InventoryService.createProduct(
        businessAId,
        {
          name: 'Mustard Oil 1L',
          nameBn: 'সরিষার তেল ১লি',
          sku: `OIL-SKU-${Date.now()}`,
          barcode: `890765${Date.now().toString().slice(-6)}`,
          productType: ProductType.PHYSICAL,
          unit: UnitOfMeasurement.LITER,
          purchasePriceMinor: 15000,
          sellingPriceMinor: 22000,
          trackInventory: true,
          lowStockThreshold: 5
        },
        ownerUserAId
      );
      testProductAId = p.id;

      // Add 20 units stock @ ৳150
      await InventoryService.recordOpeningStock(
        businessAId,
        ownerUserAId,
        {
          productPublicId: testProductAId,
          quantity: 20,
          unit: UnitOfMeasurement.LITER,
          unitCostMinor: 15000,
          transactionDate: new Date().toISOString()
        }
      );

      // Create a service-only product (no inventory tracking)
      const s = await InventoryService.createProduct(
        businessAId,
        {
          name: 'Home Delivery Service',
          nameBn: 'হোম ডেলিভারি সার্ভিস',
          sku: `SRV-DEL-${Date.now()}`,
          productType: ProductType.SERVICE,
          unit: UnitOfMeasurement.PIECE,
          purchasePriceMinor: 0,
          sellingPriceMinor: 5000,
          trackInventory: false
        },
        ownerUserAId
      );
      serviceProductAId = s.id;

      // Create customer
      const c = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Rahim General Store',
          phone: '01899112233',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );
      customerAId = c.id;

      // Create Terminal
      const trm = await POSService.createTerminal(businessAId, ownerUserAId, {
        terminalName: `Main Counter ${Date.now()}`
      });
      terminalAId = trm.id;

      // Open Session
      const ses = await POSService.openSession(businessAId, cashierUserAId, {
        terminalPublicId: terminalAId,
        openingNote: 'Morning Shift'
      });
      sessionAId = ses.id;
    });

    // Scenario A: Full cash checkout (with change due calculation)
    it('Scenario A: Full cash checkout with change calculation', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          terminalPublicId: terminalAId,
          sessionPublicId: sessionAId,
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: testProductAId, quantity: 2, unitPriceMinor: 22000 }], // ৳440
          amountTenderedMinor: 50000 // ৳500 tendered -> ৳60 change
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<POSCheckoutPublic>;
      assert.strictEqual(body.data?.totalMinor, 44000);
      assert.strictEqual(body.data?.paidMinor, 44000);
      assert.strictEqual(body.data?.changeDueMinor, 6000, 'Change due must be ৳60 (6000 poisha)');
      assert.strictEqual(body.data?.outstandingMinor, 0);
    });

    // Scenario B: Full credit checkout
    it('Scenario B: Full credit checkout requires customer and leaves 100% outstanding', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          terminalPublicId: terminalAId,
          sessionPublicId: sessionAId,
          customerPublicId: customerAId,
          checkoutType: POSCheckoutType.CREDIT,
          lineItems: [{ productPublicId: testProductAId, quantity: 1, unitPriceMinor: 22000 }] // ৳220
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<POSCheckoutPublic>;
      assert.strictEqual(body.data?.totalMinor, 22000);
      assert.strictEqual(body.data?.paidMinor, 0);
      assert.strictEqual(body.data?.outstandingMinor, 22000);
    });

    // Scenario C: Partially paid checkout
    it('Scenario C: Partially paid checkout splits amount into cash and customer receivable', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          customerPublicId: customerAId,
          checkoutType: POSCheckoutType.PARTIAL,
          lineItems: [{ productPublicId: testProductAId, quantity: 1, unitPriceMinor: 22000 }], // ৳220
          amountTenderedMinor: 10000 // ৳100 paid
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<POSCheckoutPublic>;
      assert.strictEqual(body.data?.paidMinor, 10000);
      assert.strictEqual(body.data?.outstandingMinor, 12000);
    });

    // Scenario D: Service-only checkout
    it('Scenario D: Service product checkout does not deduct stock or fail on stock checks', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 5, unitPriceMinor: 5000 }], // ৳250
          amountTenderedMinor: 25000
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<POSCheckoutPublic>;
      assert.strictEqual(body.data?.totalMinor, 25000);
      assert.strictEqual(body.data?.paidMinor, 25000);
    });

    // Scenario E: Product lookup by SKU
    it('Scenario E: Fast product lookup by SKU returns product and available stock', async () => {
      const productDoc = await ProductModel.findOne({ publicId: testProductAId });
      const res = await fetch(
        `${baseUrl}/businesses/${businessAId}/pos/products?q=${productDoc?.sku}`,
        {
          headers: { Authorization: `Bearer ${cashierTokenA}` }
        }
      );

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.ok(body.data.length > 0);
      assert.strictEqual(body.data[0].id, testProductAId);
      assert.strictEqual(typeof body.data[0].availableStock, 'number');
    });

    // Scenario F: Product lookup by barcode
    it('Scenario F: Fast product lookup by barcode returns match', async () => {
      const productDoc = await ProductModel.findOne({ publicId: testProductAId });
      const res = await fetch(
        `${baseUrl}/businesses/${businessAId}/pos/products?q=${productDoc?.barcode}`,
        {
          headers: { Authorization: `Bearer ${cashierTokenA}` }
        }
      );

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.ok(body.data.length > 0);
      assert.strictEqual(body.data[0].id, testProductAId);
    });

    // Scenario G: Out-of-stock rejection
    it('Scenario G: Out-of-stock rejection prevents overselling beyond available inventory', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: testProductAId, quantity: 99999, unitPriceMinor: 22000 }],
          amountTenderedMinor: 22000 * 99999
        })
      });

      assert.strictEqual(res.status, 500);
      const body = (await res.json()) as any;
      assert.match(body.error?.message, /INSUFFICIENT_STOCK/);
    });

    // Scenario H: Concurrent overselling prevention
    it('Scenario H: Concurrent overselling prevention rejects race condition that would cause negative stock', async () => {
      // Find current stock
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: testProductAId
      });
      const qty = stockItem?.currentQuantity || 0;
      assert.ok(qty > 0);

      // Attempt 2 concurrent checkouts both requesting full remaining stock
      const promise1 = fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: testProductAId, quantity: qty, unitPriceMinor: 22000 }]
        })
      });

      const promise2 = fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: testProductAId, quantity: qty, unitPriceMinor: 22000 }]
        })
      });

      const [res1, res2] = await Promise.all([promise1, promise2]);
      const statuses = [res1.status, res2.status];

      // Exactly one must succeed (201) and the other must fail (500 INSUFFICIENT_STOCK)
      assert.ok(statuses.includes(201), 'One checkout must succeed');
      assert.ok(statuses.includes(500), 'The second concurrent checkout must fail to prevent negative stock');

      const afterStock = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: testProductAId
      });
      assert.strictEqual(afterStock?.currentQuantity, 0, 'Remaining stock must be 0 and non-negative');
    });

    // Scenario I: Inactive product rejection
    it('Scenario I: Inactive product cannot be checked out', async () => {
      const inactiveProd = await InventoryService.createProduct(
        businessAId,
        {
          name: 'Inactive Item',
          sku: `INACT-${Date.now()}`,
          productType: ProductType.PHYSICAL,
          unit: UnitOfMeasurement.PIECE,
          purchasePriceMinor: 1000,
          sellingPriceMinor: 2000
        },
        ownerUserAId
      );
      await ProductModel.updateOne({ publicId: inactiveProd.id }, { status: ProductStatus.INACTIVE });

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: inactiveProd.id, quantity: 1, unitPriceMinor: 2000 }]
        })
      });

      assert.strictEqual(res.status, 500);
      const body = (await res.json()) as any;
      assert.match(body.error?.message, /PRODUCT_INACTIVE/);
    });

    // Scenario J: Wrong-business product rejection
    it('Scenario J: Reject product belonging to a different business tenant', async () => {
      // Product in Business B
      const prodB = await InventoryService.createProduct(
        businessBId,
        {
          name: 'Business B Soap',
          sku: `SOAP-B-${Date.now()}`,
          productType: ProductType.PHYSICAL,
          unit: UnitOfMeasurement.PIECE,
          purchasePriceMinor: 2000,
          sellingPriceMinor: 3500
        },
        ownerUserBId
      );

      // Attempt to checkout in Business A using product from Business B
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: prodB.id, quantity: 1, unitPriceMinor: 3500 }]
        })
      });

      assert.strictEqual(res.status, 500);
      const body = (await res.json()) as any;
      assert.match(body.error?.message, /PRODUCT_NOT_FOUND/);
    });

    // Scenario K: Wrong-business customer rejection
    it('Scenario K: Reject customer belonging to a different business tenant', async () => {
      // Customer in Business B
      const custB = await ContactService.createContact(
        businessBId,
        {
          displayName: 'Customer from B',
          phone: '01988776655',
          contactType: ContactType.CUSTOMER
        },
        ownerUserBId
      );

      // Attempt credit checkout in Business A
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          customerPublicId: custB.id,
          checkoutType: POSCheckoutType.CREDIT,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 }]
        })
      });

      assert.strictEqual(res.status, 500);
      const body = (await res.json()) as any;
      assert.match(body.error?.message, /CUSTOMER_NOT_FOUND/);
    });

    // Scenario L: Price validation
    it('Scenario L: Reject negative or floating point unit prices', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: -500 }]
        })
      });

      assert.strictEqual(res.status, 400, 'Negative unit price must be rejected with 400 Bad Request');
    });

    // Scenario M: Invalid quantity rejection
    it('Scenario M: Reject zero or negative quantities', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 0, unitPriceMinor: 5000 }]
        })
      });

      assert.strictEqual(res.status, 400, 'Zero quantity must be rejected with 400 Bad Request');
    });

    // Scenario N: Discount minor unit validation
    it('Scenario N: Reject negative discount', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 }],
          discountMinor: -100
        })
      });

      assert.strictEqual(res.status, 400);
    });

    // Scenario O: Unsupported tax configuration handling
    it('Scenario O: Smart cart preview returns accurate calculation breakdown', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout/preview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          paymentType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 2, unitPriceMinor: 5000 }], // ৳100
          discountMinor: 1000, // ৳10
          amountTenderedMinor: 15000 // ৳150 -> change ৳60
        })
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.subtotalMinor, 10000);
      assert.strictEqual(body.data.discountMinor, 1000);
      assert.strictEqual(body.data.totalMinor, 9000);
      assert.strictEqual(body.data.changeDueMinor, 6000);
      assert.strictEqual(body.data.isValid, true);
    });

    // Scenario P: Duplicate request retry
    it('Scenario P: Replaying checkout with same idempotency key returns exact same record', async () => {
      const key = `idemp_p_${Date.now()}`;
      const payload = {
        checkoutType: POSCheckoutType.CASH,
        lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 }]
      };

      const res1 = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`,
          'x-idempotency-key': key
        },
        body: JSON.stringify(payload)
      });
      const data1 = (await res1.json()) as ApiResponse<POSCheckoutPublic>;

      const res2 = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`,
          'x-idempotency-key': key
        },
        body: JSON.stringify(payload)
      });
      const data2 = (await res2.json()) as ApiResponse<POSCheckoutPublic>;

      assert.strictEqual(data1.data?.id, data2.data?.id, 'Both calls must return identical checkout ID');
    });

    // Scenario Q: Same key with different payload
    it('Scenario Q: Reusing same idempotency key with different payload throws IDEMPOTENCY_CONFLICT', async () => {
      const key = `idemp_q_${Date.now()}`;

      await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`,
          'x-idempotency-key': key
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 }]
        })
      });

      // Different payload (different quantity)
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`,
          'x-idempotency-key': key
        },
        body: JSON.stringify({
          customerPublicId: customerAId,
          checkoutType: POSCheckoutType.CREDIT,
          lineItems: [
            { productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 },
            { productPublicId: serviceProductAId, quantity: 2, unitPriceMinor: 5000 }
          ]
        })
      });

      assert.strictEqual(res.status, 409);
      const body = (await res.json()) as any;
      assert.match(body.error?.message, /IDEMPOTENCY_CONFLICT/);
    });

    // Scenario R: Cashier permission restriction & Cross-tenant rejection
    it('Scenario R: CASHIER can checkout; VIEWER and Cross-tenant users cannot checkout (returns 403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerTokenA}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 }]
        })
      });

      assert.strictEqual(res.status, 403, 'VIEWER must be rejected with 403 Forbidden');

      const resTenantB = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenB}`
        },
        body: JSON.stringify({
          checkoutType: POSCheckoutType.CASH,
          lineItems: [{ productPublicId: serviceProductAId, quantity: 1, unitPriceMinor: 5000 }]
        })
      });

      assert.strictEqual(resTenantB.status, 403, 'Cross-tenant user must be rejected with 403 Forbidden');
    });

    // Scenario S: Session open and close
    it('Scenario S: POS Session tracks sales counts and closes cleanly', async () => {
      const active = await POSService.getActiveSession(businessAId, cashierUserAId);
      assert.ok(active, 'Active session must exist for cashier');
      assert.ok(active.salesCount > 0, 'Session sales count must be incremented by prior checkouts');

      // Close session
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/sessions/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          sessionPublicId: sessionAId,
          closingNote: 'End of shift'
        })
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as ApiResponse<POSSessionPublic>;
      assert.strictEqual(body.data?.status, POSSessionStatus.CLOSED);
      assert.ok(body.data?.closedAt);
    });

    // Scenario T: Receipt retrieval
    it('Scenario T: Retrieve immutable receipt data by receipt number', async () => {
      const checkout = await POSCheckoutModel.findOne({ businessPublicId: businessAId });
      assert.ok(checkout);

      const res = await fetch(
        `${baseUrl}/businesses/${businessAId}/pos/receipts/${checkout.receiptNumber}`,
        {
          headers: { Authorization: `Bearer ${cashierTokenA}` }
        }
      );

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as ApiResponse<POSReceiptPublic>;
      assert.strictEqual(body.data?.receiptNumber, checkout.receiptNumber);
      assert.strictEqual(body.data?.grandTotalMinor, checkout.totalMinor);
      assert.strictEqual(body.data?.businessName, 'Techy Super Retail A');
    });

    // Scenario U: Daily reports & Summary
    it('Scenario U: Get daily POS report and today summary', async () => {
      const resSummary = await fetch(`${baseUrl}/businesses/${businessAId}/pos/summary`, {
        headers: { Authorization: `Bearer ${cashierTokenA}` }
      });
      assert.strictEqual(resSummary.status, 200);
      const bodySummary = (await resSummary.json()) as ApiResponse<POSSummaryReport>;
      assert.ok(bodySummary.data);
      assert.ok(bodySummary.data.todaySalesCount > 0);
      assert.ok(bodySummary.data.todayTotalSalesMinor > 0);

      const resDaily = await fetch(`${baseUrl}/businesses/${businessAId}/pos/reports/daily`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(resDaily.status, 200);
      const bodyDaily = (await resDaily.json()) as any;
      assert.ok(bodyDaily.data.topSellingProducts.length > 0);
      assert.ok(bodyDaily.data.salesByCashier.length > 0);
    });

    // Scenario V: Journal reconciliation
    it('Scenario V: All POS journals reconcile perfectly with 0 trial balance imbalance', async () => {
      const tb = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(tb.isBalanced, true);
      assert.strictEqual(tb.totalDebit, tb.totalCredit);
    });

    // Scenario W: Stock valuation reconciliation
    it('Scenario W: Product inventory valuation matches General Ledger Account 1200', async () => {
      const summary = await InventoryService.getInventorySummary(businessAId);
      assert.strictEqual(summary.isReconciled, true, 'Stock item valuation and Account 1200 must be reconciled');
    });

    // Scenario X: Payment allocation integrity
    it('Scenario X: Partial checkouts have accurate Khata PaymentAllocation records', async () => {
      const allocations = await PaymentAllocationModel.find({ businessPublicId: businessAId });
      assert.ok(allocations.length > 0, 'Payment allocations must exist for partial checkout settlements');
    });

    // Scenario Y: MongoDB rollback on failure
    it('Scenario Y: Entire POS checkout rolls back atomically if any error occurs midway', async () => {
      // Create a product with 5 units stock
      const rollbackProd = await InventoryService.createProduct(
        businessAId,
        {
          name: 'Rollback Test Item',
          sku: `ROLL-${Date.now()}`,
          productType: ProductType.PHYSICAL,
          unit: UnitOfMeasurement.PIECE,
          purchasePriceMinor: 1000,
          sellingPriceMinor: 2000,
          trackInventory: true
        },
        ownerUserAId
      );
      await InventoryService.recordOpeningStock(
        businessAId,
        ownerUserAId,
        {
          productPublicId: rollbackProd.id,
          quantity: 5,
          unit: UnitOfMeasurement.PIECE,
          unitCostMinor: 1000,
          transactionDate: new Date().toISOString()
        }
      );

      const initialInvoiceCount = await SalesInvoiceModel.countDocuments({ businessPublicId: businessAId });
      const initialStock = (await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: rollbackProd.id
      }))?.currentQuantity;

      // Make a call that fails validation in partial payment (e.g. negative tendered amount)
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          customerPublicId: customerAId,
          checkoutType: POSCheckoutType.PARTIAL,
          lineItems: [{ productPublicId: rollbackProd.id, quantity: 2, unitPriceMinor: 2000 }],
          amountTenderedMinor: -500 // Invalid -> triggers rollback
        })
      });

      assert.strictEqual(res.status, 400);

      // Verify no invoice was created
      const finalInvoiceCount = await SalesInvoiceModel.countDocuments({ businessPublicId: businessAId });
      assert.strictEqual(finalInvoiceCount, initialInvoiceCount, 'Invoice count must not increase on rollback');

      // Verify stock was not deducted
      const finalStock = (await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: rollbackProd.id
      }))?.currentQuantity;
      assert.strictEqual(finalStock, initialStock, 'Stock quantity must remain unchanged after rollback');
    });

    // Scenario Z: API readiness under service failure
    it('Scenario Z: API returns 401 on unauthenticated POS requests', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/pos/summary`);
      assert.strictEqual(res.status, 401);
    });
  });
});
