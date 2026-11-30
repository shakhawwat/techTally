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
import { KhataService } from '../../khata/khata.service';
import { SalesInvoiceModel } from '../sales-invoice.model';
import { PurchaseInvoiceModel } from '../../purchases/purchase-invoice.model';
import { InvoiceSequenceModel } from '../../invoices/invoice-sequence.model';
import { ProductModel } from '../../inventory/product.model';
import { ProductCategoryModel } from '../../inventory/product-category.model';
import { StockLocationModel } from '../../inventory/stock-location.model';
import { StockMovementModel } from '../../inventory/stock-movement.model';
import { StockItemModel } from '../../inventory/stock-item.model';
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
  InvoiceStatus,
  InvoicePaymentStatus,
  SalePaymentType,
  PurchasePaymentType,
  JournalSourceType,
  BusinessRole,
  ContactType,
  ApiResponse,
  SalesInvoicePublic,
  PurchaseInvoicePublic,
  SalesSummaryPublic,
  PurchasesSummaryPublic
} from '@techytally/contracts';

describe('Sales, Purchases & Invoice Management Backend Tests', () => {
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

    // 1. Provision Business A & Owner
    const regOwnerA = await AuthService.register(
      {
        email: `owner_inv_${rand}@example.com`,
        fullName: 'Owner Invoicing A',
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
        name: 'Test Invoicing Superstore A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Mirpur, Dhaka, Bangladesh'
      },
      userDocA!
    );
    businessAId = bizA.business.id;
    cleanupBusinessIds.push(businessAId);
    await AccountingService.provisionDefaultAccounts(businessAId);
    await InventoryService.ensureDefaultCategories(businessAId);

    const bizDocA = await BusinessModel.findOne({ publicId: businessAId });

    // 2. Provision Cashier in Business A
    const regCashierA = await AuthService.register(
      {
        email: `cashier_inv_${rand}@example.com`,
        fullName: 'Cashier Invoicing A',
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

    // 3. Provision Viewer in Business A
    const regViewerA = await AuthService.register(
      {
        email: `viewer_inv_${rand}@example.com`,
        fullName: 'Viewer Invoicing A',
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

    // 4. Provision Business B for tenant isolation testing
    const regOwnerB = await AuthService.register(
      {
        email: `owner_inv_b_${rand}@example.com`,
        fullName: 'Owner Invoicing B',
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
        name: 'Tenant B Superstore',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Uttara, Dhaka, Bangladesh'
      },
      userDocB!
    );
    businessBId = bizB.business.id;
    cleanupBusinessIds.push(businessBId);
    await AccountingService.provisionDefaultAccounts(businessBId);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    // Clean up test data
    await SalesInvoiceModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await PurchaseInvoiceModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await InvoiceSequenceModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await ProductModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await ProductCategoryModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await StockLocationModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await StockMovementModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await StockItemModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await ContactModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await KhataTransactionModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await PaymentAllocationModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await CashVoucherModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await AccountModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await JournalEntryModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await BusinessMembershipModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
    await BusinessModel.deleteMany({ publicId: { $in: cleanupBusinessIds } });
    await UserModel.deleteMany({ publicId: { $in: cleanupUserIds } });

    await disconnectRedis();
    await disconnectDatabase();
  });

  // =========================================================================
  // Test Suite 1: Section 21 Financial Acceptance Scenario
  // =========================================================================
  describe('1. Section 21 Financial Acceptance Scenario (End-to-End Accounting Verification)', () => {
    let customerId = '';
    let supplierId = '';
    let riceProductId = '';
    let creditSaleInvoiceId = '';
    let creditPurchaseInvoiceId = '';

    it('Initial State: Owner cash capital ৳1,000 and Rice 100 kg opening stock @ ৳50/kg = ৳5,000', async () => {
      // 1. Post Owner Cash Capital: ৳1,000 (100,000 poisha)
      const cashAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      const capitalAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3000' });
      assert.ok(cashAcc && capitalAcc);

      await AccountingService.postJournal({
        businessPublicId: businessAId,
        transactionDate: new Date(),
        sourceType: JournalSourceType.OWNER_EQUITY,
        sourceReference: 'INIT-CAPITAL',
        description: 'Initial Owner Cash Capital ৳1,000',
        lines: [
          { accountPublicId: cashAcc.publicId, debitAmount: 100000, creditAmount: 0 },
          { accountPublicId: capitalAcc.publicId, debitAmount: 0, creditAmount: 100000 }
        ],
        createdByUserPublicId: ownerUserAId
      });

      // 2. Create Product Rice
      const riceRes = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          name: 'Rice Acceptance',
          nameBn: 'চাল',
          sku: 'RICE-SEC21',
          unit: 'KILOGRAM',
          purchasePriceMinor: 5000,
          sellingPriceMinor: 8000,
          trackInventory: true
        })
      });

      assert.strictEqual(riceRes.status, 201);
      const riceData = (await riceRes.json()) as any;
      riceProductId = riceData.data.id;

      // Record Opening Stock of 100 kg @ ৳50/kg = ৳5,000 (500,000 poisha)
      const opRes = await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: riceProductId,
          quantity: 100,
          unit: 'KG',
          unitCostMinor: 5000,
          description: 'Initial stock for Rice'
        })
      });
      assert.strictEqual(opRes.status, 201);

      // 3. Create Customer and Supplier Contacts
      const cust = await ContactService.createContact(
        businessAId,
        {
          contactType: ContactType.CUSTOMER,
          displayName: 'Akash Customer'
        },
        ownerUserAId
      );
      customerId = cust.id;

      const supp = await ContactService.createContact(
        businessAId,
        {
          contactType: ContactType.SUPPLIER,
          displayName: 'Bengal Rice Mills'
        },
        ownerUserAId
      );
      supplierId = supp.id;

      // Verify Initial Trial Balance
      const initialTb = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(initialTb.isBalanced, true, 'Initial TB must be balanced');
      assert.strictEqual(initialTb.totalDebit, 600000); // ৳1,000 cash + ৳5,000 inventory
      assert.strictEqual(initialTb.totalCredit, 600000); // ৳1,000 capital + ৳5,000 opening equity
    });

    it('Step A: Credit sale of 10 kg Rice at ৳80/kg = ৳800 to Customer', async () => {
      // Create and Issue Credit Sales Invoice
      const saleRes = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          customerPublicId: customerId,
          invoiceDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
          paymentType: SalePaymentType.CREDIT,
          issueImmediately: true,
          lineItems: [
            {
              productPublicId: riceProductId,
              quantity: 10,
              unitPriceMinor: 8000 // ৳80.00
            }
          ]
        })
      });

      assert.strictEqual(saleRes.status, 201);
      const saleBody = (await saleRes.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(saleBody.data);
      assert.strictEqual(saleBody.data.invoiceStatus, InvoiceStatus.ISSUED);
      assert.strictEqual(saleBody.data.paymentStatus, InvoicePaymentStatus.UNPAID);
      assert.strictEqual(saleBody.data.totalMinor, 80000); // ৳800
      assert.strictEqual(saleBody.data.outstandingMinor, 80000);
      assert.ok(saleBody.data.invoiceNumber.startsWith('SALE-'));
      assert.ok(saleBody.data.journalPublicId);
      assert.ok(saleBody.data.cogsJournalPublicId);
      creditSaleInvoiceId = saleBody.data.publicId;

      // Verify Rice Stock deduction & valuation
      const riceStock = await InventoryService.getProductById(businessAId, riceProductId);
      assert.strictEqual(riceStock.currentStockQuantity, 90, 'Remaining quantity must be 90 kg');
      assert.strictEqual(riceStock.stockValuationMinor, 450000, 'Remaining inventory valuation must be ৳4,500');

      // Verify Customer Khata due balance
      const custSummary = await KhataService.getContactBalance(businessAId, customerId);
      assert.strictEqual(custSummary.receivableDue, 80000, 'Customer receivable due must be ৳800');
    });

    it('Step B: Customer pays ৳300 cash against the credit invoice', async () => {
      const payRes = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices/${creditSaleInvoiceId}/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountMinor: 30000, // ৳300
          paymentMethod: 'CASH',
          description: 'Partial customer payment ৳300'
        })
      });

      assert.strictEqual(payRes.status, 200);
      const payBody = (await payRes.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(payBody.data);
      assert.strictEqual(payBody.data.paymentStatus, InvoicePaymentStatus.PARTIALLY_PAID);
      assert.strictEqual(payBody.data.paidMinor, 30000);
      assert.strictEqual(payBody.data.outstandingMinor, 50000); // ৳500 left

      // Verify Cashbox CashVoucher created
      const voucher = await CashVoucherModel.findOne({
        businessPublicId: businessAId,
        payeeOrPayerName: 'Akash Customer'
      });
      assert.ok(voucher, 'Cash voucher should exist for customer collection');
      assert.strictEqual(voucher.amountPoisha, 30000);

      // Verify Customer Khata balance
      const custSummary = await KhataService.getContactBalance(businessAId, customerId);
      assert.strictEqual(custSummary.receivableDue, 50000, 'Customer receivable due must now be ৳500');
    });

    it('Step C: Credit purchase of 20 kg Rice at ৳60/kg = ৳1,200 from Supplier', async () => {
      const purRes = await fetch(`${baseUrl}/businesses/${businessAId}/purchases/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          supplierPublicId: supplierId,
          supplierInvoiceReference: 'BILL-BRM-001',
          purchaseDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + 15 * 86400000).toISOString(),
          paymentType: PurchasePaymentType.CREDIT,
          issueImmediately: true,
          lineItems: [
            {
              productPublicId: riceProductId,
              quantity: 20,
              unitPriceMinor: 6000 // ৳60.00
            }
          ]
        })
      });

      assert.strictEqual(purRes.status, 201);
      const purBody = (await purRes.json()) as ApiResponse<PurchaseInvoicePublic>;
      assert.ok(purBody.data);
      assert.strictEqual(purBody.data.invoiceStatus, InvoiceStatus.ISSUED);
      assert.strictEqual(purBody.data.paymentStatus, InvoicePaymentStatus.UNPAID);
      assert.strictEqual(purBody.data.totalMinor, 120000); // ৳1,200
      assert.strictEqual(purBody.data.outstandingMinor, 120000);
      assert.ok(purBody.data.invoiceNumber.startsWith('PUR-'));
      creditPurchaseInvoiceId = purBody.data.publicId;

      // Verify Rice Stock increment: 90 + 20 = 110 kg, valuation: 450,000 + 120,000 = 570,000 poisha (৳5,700)
      const riceStock = await InventoryService.getProductById(businessAId, riceProductId);
      assert.strictEqual(riceStock.currentStockQuantity, 110, 'Total Rice stock must be 110 kg');
      assert.strictEqual(riceStock.stockValuationMinor, 570000, 'Total Rice valuation must be ৳5,700');

      // Verify Supplier Khata debt
      const suppSummary = await KhataService.getContactBalance(businessAId, supplierId);
      assert.strictEqual(suppSummary.payableDue, 120000, 'Supplier payable due must be ৳1,200');
    });

    it('Step D: Pay supplier ৳400 cash against the purchase invoice', async () => {
      const payRes = await fetch(`${baseUrl}/businesses/${businessAId}/purchases/invoices/${creditPurchaseInvoiceId}/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountMinor: 40000, // ৳400
          paymentMethod: 'CASH',
          description: 'Partial supplier payment ৳400'
        })
      });

      assert.strictEqual(payRes.status, 200);
      const payBody = (await payRes.json()) as ApiResponse<PurchaseInvoicePublic>;
      assert.ok(payBody.data);
      assert.strictEqual(payBody.data.paymentStatus, InvoicePaymentStatus.PARTIALLY_PAID);
      assert.strictEqual(payBody.data.paidMinor, 40000);
      assert.strictEqual(payBody.data.outstandingMinor, 80000); // ৳800 left

      // Verify Supplier Khata balance
      const suppSummary = await KhataService.getContactBalance(businessAId, supplierId);
      assert.strictEqual(suppSummary.payableDue, 80000, 'Supplier payable debt must now be ৳800');
    });

    it('Step E: Complete Financial Acceptance Verification & Zero-Imbalance Trial Balance', async () => {
      // Verify General Ledger Account Balances
      const cashAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      const arAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1100' });
      const invAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1200' });
      const apAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '2000' });
      const capAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3000' });
      const opEqAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3900' });
      const revAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '4000' });
      const cogsAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '5000' });

      const [cashBal, arBal, invBal, apBal, capBal, opEqBal, revBal, cogsBal] = await Promise.all([
        AccountingService.getAccountBalance(businessAId, cashAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, arAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, invAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, apAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, capAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, opEqAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, revAcc!.publicId),
        AccountingService.getAccountBalance(businessAId, cogsAcc!.publicId)
      ]);

      // Cash: 100,000 + 30,000 - 40,000 = 90,000 poisha (৳900)
      assert.strictEqual(cashBal.netBalance, 90000, 'Cash on Hand must be ৳900 (90,000 poisha)');
      // AR: 80,000 - 30,000 = 50,000 poisha (৳500)
      assert.strictEqual(arBal.netBalance, 50000, 'Accounts Receivable must be ৳500 (50,000 poisha)');
      // Inventory: 500,000 - 50,000 + 120,000 = 570,000 poisha (৳5,700)
      assert.strictEqual(invBal.netBalance, 570000, 'Inventory Asset must be ৳5,700 (570,000 poisha)');
      // AP: 120,000 - 40,000 = 80,000 poisha (৳800)
      assert.strictEqual(apBal.netBalance, 80000, 'Accounts Payable must be ৳800 (80,000 poisha)');
      // Capital: 100,000 poisha (৳1,000)
      assert.strictEqual(capBal.netBalance, 100000, 'Owner Capital must be ৳1,000 (100,000 poisha)');
      // Opening Equity: 500,000 poisha (৳5,000)
      assert.strictEqual(opEqBal.netBalance, 500000, 'Opening Equity must be ৳5,000 (500,000 poisha)');
      // Sales Revenue: 80,000 poisha (৳800)
      assert.strictEqual(revBal.netBalance, 80000, 'Sales Revenue must be ৳800 (80,000 poisha)');
      // COGS: 50,000 poisha (৳500)
      assert.strictEqual(cogsBal.netBalance, 50000, 'COGS must be ৳500 (50,000 poisha)');

      // Verify Trial Balance is 100% balanced
      const trialBalance = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(trialBalance.isBalanced, true, 'Trial balance must be completely balanced');
      assert.strictEqual(trialBalance.totalDebit, trialBalance.totalCredit);
      // Total Debits: Cash(90k) + AR(50k) + Inventory(570k) + COGS(50k) = 760,000 poisha (৳7,600)
      assert.strictEqual(trialBalance.totalDebit, 760000);
      assert.strictEqual(trialBalance.totalCredit, 760000);

      // Verify Subledger reconciliations
      const custSummary = await KhataService.getContactBalance(businessAId, customerId);
      assert.strictEqual(custSummary.receivableDue, arBal.netBalance, 'Khata customer due must match AR GL');

      const suppSummary = await KhataService.getContactBalance(businessAId, supplierId);
      assert.strictEqual(suppSummary.payableDue, apBal.netBalance, 'Khata supplier payable must match AP GL');

      const invSummary = await InventoryService.getInventorySummary(businessAId);
      assert.strictEqual(invSummary.totalStockValueMinor, invBal.netBalance, 'Stock valuation must match Inventory GL');
    });
  });

  // =========================================================================
  // Test Suite 2: Core Invoicing Features & Workflows
  // =========================================================================
  describe('2. Core Invoicing Features & Workflows', () => {
    let draftInvoiceId = '';
    let testProductId = '';

    before(async () => {
      // Create a test product
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          name: 'Sugar Test',
          sku: 'SUGAR-TEST',
          unit: 'KILOGRAM',
          purchasePriceMinor: 10000, // ৳100
          sellingPriceMinor: 14000, // ৳140
          trackInventory: true
        })
      });
      const data = (await res.json()) as any;
      testProductId = data.data.id;

      // Record Opening Stock of 50 kg
      await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          productPublicId: testProductId,
          quantity: 50,
          unit: 'KG',
          unitCostMinor: 10000,
          description: 'Initial stock for Sugar'
        })
      });
    });

    it('creates a DRAFT sales invoice without posting journals or altering stock', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          customerName: 'Walking Guest',
          invoiceDate: new Date().toISOString(),
          dueDate: new Date().toISOString(),
          paymentType: SalePaymentType.CASH,
          issueImmediately: false, // DRAFT
          lineItems: [
            {
              productPublicId: testProductId,
              quantity: 5,
              unitPriceMinor: 14000
            }
          ]
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(body.data);
      assert.strictEqual(body.data.invoiceStatus, InvoiceStatus.DRAFT);
      assert.strictEqual(body.data.journalPublicId, null);
      assert.strictEqual(body.data.totalMinor, 70000); // 5 * 140 = ৳700
      draftInvoiceId = body.data.publicId;

      // Stock must NOT be deducted while in DRAFT
      const prod = await InventoryService.getProductById(businessAId, testProductId);
      assert.strictEqual(prod.currentStockQuantity, 50, 'Stock must remain untouched for draft');
    });

    it('updates a DRAFT sales invoice successfully', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices/${draftInvoiceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          discountMinor: 5000, // ৳50 discount
          lineItems: [
            {
              productPublicId: testProductId,
              quantity: 10, // Changed to 10
              unitPriceMinor: 14000
            }
          ]
        })
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(body.data);
      assert.strictEqual(body.data.subtotalMinor, 140000); // 10 * 140 = ৳1,400
      assert.strictEqual(body.data.discountMinor, 5000);
      assert.strictEqual(body.data.totalMinor, 135000); // ৳1,350
    });

    it('issues the DRAFT sales invoice, deducting stock and posting journals', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices/${draftInvoiceId}/issue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        }
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(body.data);
      assert.strictEqual(body.data.invoiceStatus, InvoiceStatus.ISSUED);
      assert.strictEqual(body.data.paymentStatus, InvoicePaymentStatus.PAID); // CASH sale
      assert.ok(body.data.journalPublicId);
      assert.ok(body.data.cogsJournalPublicId);

      // Stock is now deducted: 50 - 10 = 40 kg
      const prod = await InventoryService.getProductById(businessAId, testProductId);
      assert.strictEqual(prod.currentStockQuantity, 40);
    });

    it('blocks updating an ISSUED invoice with error IMMUTABLE_INVOICE', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices/${draftInvoiceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          discountMinor: 1000
        })
      });

      assert.strictEqual(res.status, 500);
      const err = (await res.json()) as any;
      assert.ok(err.error?.message.includes('IMMUTABLE_INVOICE'));
    });

    it('records a direct Cash Purchase, increasing stock and posting Cash credit immediately', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/purchases/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          supplierName: 'Spot Cash Supplier',
          purchaseDate: new Date().toISOString(),
          dueDate: new Date().toISOString(),
          paymentType: PurchasePaymentType.CASH,
          issueImmediately: true,
          lineItems: [
            {
              productPublicId: testProductId,
              quantity: 15, // 15 kg
              unitPriceMinor: 10000 // ৳100
            }
          ]
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<PurchaseInvoicePublic>;
      assert.ok(body.data);
      assert.strictEqual(body.data.invoiceStatus, InvoiceStatus.ISSUED);
      assert.strictEqual(body.data.paymentStatus, InvoicePaymentStatus.PAID);
      assert.strictEqual(body.data.totalMinor, 150000); // ৳1,500
      assert.ok(body.data.cashTransactionPublicId);

      // Stock is now 40 + 15 = 55 kg
      const prod = await InventoryService.getProductById(businessAId, testProductId);
      assert.strictEqual(prod.currentStockQuantity, 55);
    });

    it('records a non-stock expense purchase (Office Stationery) debited to Operating Expenses (6000)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/purchases/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          supplierName: 'Dhaka Paper Mart',
          purchaseDate: new Date().toISOString(),
          dueDate: new Date().toISOString(),
          paymentType: PurchasePaymentType.CASH,
          issueImmediately: true,
          lineItems: [
            {
              productName: 'Printing Paper & Folders',
              quantity: 2,
              unit: 'BOX',
              unitPriceMinor: 25000 // ৳250
            }
          ]
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as ApiResponse<PurchaseInvoicePublic>;
      assert.ok(body.data);
      assert.strictEqual(body.data.invoiceStatus, InvoiceStatus.ISSUED);
      assert.strictEqual(body.data.totalMinor, 50000); // ৳500

      // Verify Operating Expenses Account (6000) was debited
      const expAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '6000' });
      const expBal = await AccountingService.getAccountBalance(businessAId, expAcc!.publicId);
      assert.ok(expBal.netBalance >= 50000, 'Operating expenses must reflect non-stock purchase');
    });

    it('generates gapless, sequential invoice numbers formatted by year', async () => {
      const res1 = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          paymentType: SalePaymentType.CASH,
          issueImmediately: false,
          lineItems: [{ productName: 'Quick Item A', quantity: 1, unitPriceMinor: 1000 }]
        })
      });
      const data1 = (await res1.json()) as any;

      const res2 = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          paymentType: SalePaymentType.CASH,
          issueImmediately: false,
          lineItems: [{ productName: 'Quick Item B', quantity: 1, unitPriceMinor: 1000 }]
        })
      });
      const data2 = (await res2.json()) as any;

      const num1 = data1.data.invoiceNumber;
      const num2 = data2.data.invoiceNumber;
      const curYear = new Date().getFullYear();

      assert.ok(num1.startsWith(`SALE-${curYear}-`));
      assert.ok(num2.startsWith(`SALE-${curYear}-`));

      const seq1 = parseInt(num1.split('-')[2], 10);
      const seq2 = parseInt(num2.split('-')[2], 10);
      assert.strictEqual(seq2, seq1 + 1, 'Invoice numbers must be sequential and gapless');
    });
  });

  // =========================================================================
  // Test Suite 3: Integrity Guards, Edge Cases & Security
  // =========================================================================
  describe('3. Integrity Guards, Edge Cases & Security', () => {
    let overpaymentInvoiceId = '';
    let guardProductId = '';

    before(async () => {
      // Create limited stock product (only 5 units)
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          name: 'Limited Oil',
          sku: 'OIL-LIMIT',
          unit: 'LITER',
          purchasePriceMinor: 20000,
          sellingPriceMinor: 25000,
          trackInventory: true
        })
      });
      const data = (await res.json()) as any;
      guardProductId = data.data.id;

      // Record Opening Stock of 5 LITER
      await fetch(`${baseUrl}/businesses/${businessAId}/inventory/opening-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          productPublicId: guardProductId,
          quantity: 5,
          unit: 'LITER',
          unitCostMinor: 20000,
          description: 'Limited oil stock'
        })
      });

      // Create a customer contact for overpayment testing
      const guardCust = await ContactService.createContact(
        businessAId,
        {
          contactType: ContactType.CUSTOMER,
          displayName: 'Overpay Tester'
        },
        ownerUserAId
      );

      // Create a credit invoice for overpayment testing (due ৳100)
      const invRes = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          customerPublicId: guardCust.id,
          paymentType: SalePaymentType.CREDIT,
          issueImmediately: true,
          lineItems: [
            {
              productName: 'Service Fee',
              quantity: 1,
              unitPriceMinor: 10000 // ৳100
            }
          ]
        })
      });
      const invData = (await invRes.json()) as any;
      overpaymentInvoiceId = invData.data.publicId;
    });

    it('Overpayment Guard: Rejects payment exceeding outstanding invoice balance', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices/${overpaymentInvoiceId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          amountMinor: 15000, // ৳150 when due is only ৳100
          paymentMethod: 'CASH'
        })
      });

      assert.strictEqual(res.status, 400);
      const body = (await res.json()) as any;
      assert.ok(body.error?.message.includes('OVERPAYMENT_REJECTED'));
    });

    it('Negative Stock Prevention: Rejects issuing sales invoice when quantity exceeds stock on hand', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
        body: JSON.stringify({
          paymentType: SalePaymentType.CASH,
          issueImmediately: true,
          lineItems: [
            {
              productPublicId: guardProductId,
              quantity: 10, // Stock on hand is only 5
              unitPriceMinor: 25000
            }
          ]
        })
      });

      assert.strictEqual(res.status, 500);
      const body = (await res.json()) as any;
      assert.ok(body.error?.message.includes('INSUFFICIENT_STOCK'));
    });

    it('Multi-tenant Isolation: Business B cannot access or issue Business A invoices', async () => {
      // Business B attempts to read Business A invoice
      const res = await fetch(`${baseUrl}/businesses/${businessBId}/sales/invoices/${overpaymentInvoiceId}`, {
        headers: { Authorization: `Bearer ${ownerTokenB}` }
      });

      assert.strictEqual(res.status, 500);
      const body = (await res.json()) as any;
      assert.ok(body.error?.message.includes('INVOICE_NOT_FOUND'));
    });

    it('RBAC Guard: VIEWER cannot create sales invoices (HTTP 403)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerTokenA}` },
        body: JSON.stringify({
          paymentType: SalePaymentType.CASH,
          lineItems: [{ productName: 'Denied Item', quantity: 1, unitPriceMinor: 1000 }]
        })
      });

      assert.strictEqual(res.status, 403);
    });

    it('RBAC Guard: CASHIER cannot issue purchase invoices (HTTP 403)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/purchases/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cashierTokenA}` },
        body: JSON.stringify({
          paymentType: PurchasePaymentType.CASH,
          issueImmediately: true,
          lineItems: [{ productName: 'Denied Purchase', quantity: 1, unitPriceMinor: 1000 }]
        })
      });

      assert.strictEqual(res.status, 403);
    });

    it('Idempotent Request Replay: Replaying invoice creation with same key returns existing invoice', async () => {
      const idempotencyKey = `idem_sale_${Date.now()}`;

      const res1 = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`,
          'x-idempotency-key': idempotencyKey
        },
        body: JSON.stringify({
          paymentType: SalePaymentType.CASH,
          issueImmediately: false,
          lineItems: [{ productName: 'Idempotent Test Item', quantity: 1, unitPriceMinor: 1200 }]
        })
      });

      assert.strictEqual(res1.status, 201);
      const data1 = (await res1.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(data1.data);

      // Replay with exact same idempotency key
      const res2 = await fetch(`${baseUrl}/businesses/${businessAId}/sales/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`,
          'x-idempotency-key': idempotencyKey
        },
        body: JSON.stringify({
          paymentType: SalePaymentType.CASH,
          issueImmediately: false,
          lineItems: [{ productName: 'Idempotent Test Item', quantity: 1, unitPriceMinor: 1200 }]
        })
      });

      assert.ok(res2.status === 200 || res2.status === 201);
      const data2 = (await res2.json()) as ApiResponse<SalesInvoicePublic>;
      assert.ok(data2.data);
      assert.strictEqual(data2.data.publicId, data1.data.publicId);
      assert.strictEqual(data2.data.invoiceNumber, data1.data.invoiceNumber);
    });

    it('Invoice Dashboard Endpoints: /invoices/outstanding and /invoices/recent return accurate data', async () => {
      const outRes = await fetch(`${baseUrl}/businesses/${businessAId}/invoices/outstanding`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(outRes.status, 200);
      const outBody = (await outRes.json()) as any;
      assert.ok(outBody.data.totalReceivablesMinor > 0);
      assert.ok(outBody.data.totalPayablesMinor > 0);
      assert.ok(Array.isArray(outBody.data.outstandingSalesInvoices));
      assert.ok(Array.isArray(outBody.data.outstandingPurchaseInvoices));

      const recRes = await fetch(`${baseUrl}/businesses/${businessAId}/invoices/recent?limit=5`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(recRes.status, 200);
      const recBody = (await recRes.json()) as any;
      assert.ok(Array.isArray(recBody.data.recentSalesInvoices));
      assert.ok(Array.isArray(recBody.data.recentPurchaseInvoices));
    });

    it('Sales & Purchases Summary Endpoints: calculate total revenue and purchases accurately', async () => {
      const salesSumRes = await fetch(`${baseUrl}/businesses/${businessAId}/sales/summary`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(salesSumRes.status, 200);
      const salesSumBody = (await salesSumRes.json()) as ApiResponse<SalesSummaryPublic>;
      assert.ok(salesSumBody.data);
      assert.ok(salesSumBody.data.totalSalesMinor > 0);
      assert.ok(salesSumBody.data.totalInvoicesCount > 0);

      const purSumRes = await fetch(`${baseUrl}/businesses/${businessAId}/purchases/summary`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(purSumRes.status, 200);
      const purSumBody = (await purSumRes.json()) as ApiResponse<PurchasesSummaryPublic>;
      assert.ok(purSumBody.data);
      assert.ok(purSumBody.data.totalPurchasesMinor > 0);
      assert.ok(purSumBody.data.totalInvoicesCount > 0);
    });
  });
});
