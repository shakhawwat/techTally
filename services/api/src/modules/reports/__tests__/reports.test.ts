import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { UserModel } from '../../auth/user.model';
import { BusinessService } from '../../businesses/business.service';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import { AccountingService } from '../../accounting/accounting.service';
import { AccountModel } from '../../accounting/account.model';
import { JournalEntryModel } from '../../accounting/journal-entry.model';
import { ProductModel } from '../../inventory/product.model';
import { StockLocationModel } from '../../inventory/stock-location.model';
import { StockItemModel } from '../../inventory/stock-item.model';
import { ContactModel } from '../../contacts/contact.model';
import { SalesService } from '../../sales/sales.service';
import { PurchasesService } from '../../purchases/purchases.service';
import { KhataService } from '../../khata/khata.service';
import { ProfitLossReportService } from '../profit-loss.service';
import { BalanceSheetReportService } from '../balance-sheet.service';
import { CashFlowReportService } from '../cash-flow.service';
import { TrialBalanceReportService } from '../trial-balance-report.service';
import { GeneralLedgerReportService } from '../general-ledger-report.service';
import { ReceivablesReportService } from '../receivables-report.service';
import { PayablesReportService } from '../payables-report.service';
import { SalesAnalyticsService } from '../sales-analytics.service';
import { PurchaseAnalyticsService } from '../purchase-analytics.service';
import { InventoryAnalyticsService } from '../inventory-analytics.service';
import { OwnerDashboardService } from '../owner-dashboard.service';
import { ReportReconciliationService } from '../report-reconciliation.service';
import { ReportExportService } from '../report-export.service';
import {
  CurrencyCode,
  JournalSourceType,
  BusinessRole,
  ContactType,
  ProductStatus,
  ProductType,
  SalePaymentType,
  PurchasePaymentType,
  ReportPeriodPreset
} from '@techytally/contracts';

describe('Financial Reporting & Analytics Engine Tests', () => {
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

  let emptyBusinessId = '';

  let riceProductAId = '';
  let customerContactAId = '';
  let supplierContactAId = '';
  let mainLocationAId = '';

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

    // 1. Business A & Owner
    const regOwnerA = await AuthService.register(
      {
        email: `rep_owner_a_${rand}@example.com`,
        fullName: 'Reports Owner A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      { ipAddress: '127.0.0.1', userAgent: 'test-agent' }
    );
    ownerTokenA = regOwnerA.accessToken;
    ownerUserAId = regOwnerA.user.id;
    cleanupUserIds.push(ownerUserAId);

    const userADoc = await UserModel.findOne({ publicId: ownerUserAId });
    const bizA = await BusinessService.createBusiness(
      {
        name: `Reports Business A ${rand}`,
        businessType: 'Retail Grocery'
      },
      userADoc!
    );
    businessAId = bizA.business.id;
    cleanupBusinessIds.push(businessAId);

    // 2. Add Cashier for Business A
    const regCashierA = await AuthService.register(
      {
        email: `rep_cashier_a_${rand}@example.com`,
        fullName: 'Cashier A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      { ipAddress: '127.0.0.1', userAgent: 'test-agent' }
    );
    cashierTokenA = regCashierA.accessToken;
    cashierUserAId = regCashierA.user.id;
    cleanupUserIds.push(cashierUserAId);

    const bizDocA = await BusinessModel.findOne({ publicId: businessAId });
    const cashierDoc = await UserModel.findOne({ publicId: cashierUserAId });
    await BusinessMembershipModel.create({
      businessId: bizDocA!._id,
      businessPublicId: businessAId,
      userId: cashierDoc!._id,
      userPublicId: cashierUserAId,
      role: BusinessRole.CASHIER
    });

    // 3. Business B & Owner (for isolation tests)
    const regOwnerB = await AuthService.register(
      {
        email: `rep_owner_b_${rand}@example.com`,
        fullName: 'Reports Owner B',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      { ipAddress: '127.0.0.1', userAgent: 'test-agent' }
    );
    ownerTokenB = regOwnerB.accessToken;
    ownerUserBId = regOwnerB.user.id;
    cleanupUserIds.push(ownerUserBId);

    const userBDoc = await UserModel.findOne({ publicId: ownerUserBId });
    const bizB = await BusinessService.createBusiness(
      {
        name: `Reports Business B ${rand}`,
        businessType: 'Hardware Store'
      },
      userBDoc!
    );
    businessBId = bizB.business.id;
    cleanupBusinessIds.push(businessBId);

    // 4. Empty Business for edge-case testing
    const bizEmpty = await BusinessService.createBusiness(
      {
        name: `Empty Reports Business ${rand}`,
        businessType: 'Empty Testing'
      },
      userADoc!
    );
    emptyBusinessId = bizEmpty.business.id;
    cleanupBusinessIds.push(emptyBusinessId);

    // 5. Setup Master Data for Business A
    const loc = new StockLocationModel({
      businessPublicId: businessAId,
      name: 'Main Store',
      code: 'MAIN',
      isDefault: true,
      status: 'ACTIVE'
    });
    await loc.save();
    mainLocationAId = loc.publicId;

    // Create Rice Product: 100 kg Rice
    const riceProd = new ProductModel({
      businessPublicId: businessAId,
      name: 'Miniket Rice',
      sku: 'SKU-RICE-REPORT',
      productType: ProductType.PHYSICAL,
      unit: 'KG',
      purchasePriceMinor: 5000, // ৳50.00
      sellingPriceMinor: 8000, // ৳80.00
      trackInventory: true,
      lowStockThreshold: 15,
      status: ProductStatus.ACTIVE,
      createdBy: ownerUserAId
    });
    await riceProd.save();
    riceProductAId = riceProd.publicId;

    // Create Stock Item for Rice: 100 kg @ ৳50/kg = ৳5,000 (500,000 poisha)
    const stockItem = new StockItemModel({
      businessPublicId: businessAId,
      productPublicId: riceProductAId,
      locationPublicId: mainLocationAId,
      currentQuantity: 100,
      unit: 'KG',
      averageCostMinor: 5000,
      totalValueMinor: 500000,
      openingQuantity: 100,
      openingValueMinor: 500000,
      totalQuantityIn: 100,
      totalQuantityOut: 0
    });
    await stockItem.save();

    // Create Customer & Supplier
    const customer = new ContactModel({
      businessPublicId: businessAId,
      contactType: ContactType.CUSTOMER,
      displayName: 'Rahim Karim',
      phone: '01711000001',
      createdByUserPublicId: ownerUserAId
    });
    await customer.save();
    customerContactAId = customer.publicId;

    const supplier = new ContactModel({
      businessPublicId: businessAId,
      contactType: ContactType.SUPPLIER,
      displayName: 'Bhai Bhai Agro',
      phone: '01811000001',
      createdByUserPublicId: ownerUserAId
    });
    await supplier.save();
    supplierContactAId = supplier.publicId;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  describe('1. Section 22 & 23 Financial Acceptance Scenario', () => {
    it('Establishes Opening Balances: Cash Capital ৳1,000 and Inventory ৳5,000', async () => {
      const cashAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      const capitalAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3000' });
      const invAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1200' });
      const obEquityAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3900' });

      // Opening Cash Capital = ৳1,000 (100,000 poisha) - established before reporting period
      await AccountingService.postJournal({
        businessPublicId: businessAId,
        transactionDate: new Date('2026-01-01T00:00:00.000Z'),
        sourceType: JournalSourceType.OWNER_EQUITY,
        sourceReference: 'OP-CAPITAL-01',
        description: 'Initial Owner Capital Deposit',
        currency: CurrencyCode.BDT,
        createdByUserPublicId: ownerUserAId,
        lines: [
          { accountPublicId: cashAcc!.publicId, debitAmount: 100000, creditAmount: 0 },
          { accountPublicId: capitalAcc!.publicId, debitAmount: 0, creditAmount: 100000 }
        ]
      });

      // Opening Inventory = 100 kg Rice @ ৳50 = ৳5,000 (500,000 poisha) - established before reporting period
      await AccountingService.postJournal({
        businessPublicId: businessAId,
        transactionDate: new Date('2026-01-01T00:00:00.000Z'),
        sourceType: JournalSourceType.OPENING_BALANCE,
        sourceReference: 'OP-INV-01',
        description: 'Opening Stock for Rice 100kg',
        currency: CurrencyCode.BDT,
        createdByUserPublicId: ownerUserAId,
        lines: [
          { accountPublicId: invAcc!.publicId, debitAmount: 500000, creditAmount: 0 },
          { accountPublicId: obEquityAcc!.publicId, debitAmount: 0, creditAmount: 500000 }
        ]
      });

      // Verify Beginning Balance Sheet: Assets = ৳6,000, Liabilities = ৳0, Equity = ৳6,000
      const bsOpening = await BalanceSheetReportService.generateReport(businessAId);
      assert.strictEqual(bsOpening.assets.totalAssetsMinor, 600000); // ৳6,000
      assert.strictEqual(bsOpening.liabilities.totalLiabilitiesMinor, 0);
      assert.strictEqual(bsOpening.equity.totalEquityMinor, 600000); // ৳6,000
      assert.strictEqual(bsOpening.isBalanced, true);
      assert.strictEqual(bsOpening.discrepancyMinor, 0);
    });

    it('Transaction A: Credit sale of 10 kg Rice @ ৳80/kg = ৳800 (COGS = ৳500)', async () => {
      // Sell 10 kg Rice on credit to Rahim Karim
      const saleInvoice = await SalesService.createSalesInvoice(
        businessAId,
        ownerUserAId,
        {
          customerPublicId: customerContactAId,
          paymentType: SalePaymentType.CREDIT,
          lineItems: [
            {
              productPublicId: riceProductAId,
              productName: 'Miniket Rice',
              sku: 'SKU-RICE-REPORT',
              quantity: 10,
              unit: 'KG',
              unitPriceMinor: 8000
            }
          ],
          discountMinor: 0,
          description: 'Transaction A: Credit Sale 10kg Rice',
          issueImmediately: true
        }
      );

      assert.strictEqual(saleInvoice.totalMinor, 80000); // ৳800
      assert.strictEqual(saleInvoice.outstandingMinor, 80000); // ৳800 due
      assert.strictEqual(saleInvoice.invoiceStatus, 'ISSUED');

      // Verify stock deducted to 90 kg
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProductAId
      });
      assert.strictEqual(stockItem!.currentQuantity, 90);
    });

    it('Transaction B: Customer cash collection of ৳300', async () => {
      // Rahim pays ৳300 cash against credit balance
      await KhataService.recordCustomerCollection(
        businessAId,
        {
          contactId: customerContactAId,
          amountMinor: 30000, // ৳300
          paymentMethod: 'CASH',
          description: 'Transaction B: Customer payment received'
        },
        ownerUserAId
      );

      // Verify AR reduced: Customer due is now ৳500 (50,000 poisha)
      const contactBal = await KhataService.getContactBalance(businessAId, customerContactAId);
      assert.strictEqual(contactBal.receivableDue, 50000); // ৳500
    });

    it('Transaction C: Credit inventory purchase of 20 kg Rice @ ৳60/kg = ৳1,200', async () => {
      // Credit purchase of 20 kg Rice @ ৳60 = ৳1,200 from Bhai Bhai Agro
      const purchaseInvoice = await PurchasesService.createPurchaseInvoice(
        businessAId,
        ownerUserAId,
        {
          supplierPublicId: supplierContactAId,
          paymentType: PurchasePaymentType.CREDIT,
          lineItems: [
            {
              productPublicId: riceProductAId,
              productName: 'Miniket Rice',
              quantity: 20,
              unit: 'KG',
              unitPriceMinor: 6000
            }
          ],
          discountMinor: 0,
          description: 'Transaction C: Credit Purchase 20kg Rice',
          issueImmediately: true
        }
      );

      assert.strictEqual(purchaseInvoice.totalMinor, 120000); // ৳1,200
      assert.strictEqual(purchaseInvoice.outstandingMinor, 120000); // ৳1,200 due

      // Stock is now 90 + 20 = 110 kg
      const stockItem = await StockItemModel.findOne({
        businessPublicId: businessAId,
        productPublicId: riceProductAId
      });
      assert.strictEqual(stockItem!.currentQuantity, 110);
    });

    it('Transaction D: Supplier cash payment of ৳400', async () => {
      // Pay supplier ৳400 cash
      await KhataService.recordSupplierPayment(
        businessAId,
        {
          contactId: supplierContactAId,
          amountMinor: 40000, // ৳400
          paymentMethod: 'CASH',
          description: 'Transaction D: Supplier payment'
        },
        ownerUserAId
      );

      // Supplier AP remaining = ৳800 (80,000 poisha)
      const supplierBal = await KhataService.getContactBalance(businessAId, supplierContactAId);
      assert.strictEqual(supplierBal.payableDue, 80000); // ৳800
    });

    it('Verifies Section 23 Expected Profit & Loss Statement', async () => {
      const pnl = await ProfitLossReportService.generateReport(businessAId);

      // Revenue = ৳800 (80,000 poisha)
      assert.strictEqual(pnl.revenue.totalRevenueMinor, 80000);
      // COGS = ৳500 (50,000 poisha)
      assert.strictEqual(pnl.costOfGoodsSold.totalCogsMinor, 50000);
      // Gross Profit = ৳300 (30,000 poisha)
      assert.strictEqual(pnl.grossProfitMinor, 30000);
      // Operating Expenses = ৳0
      assert.strictEqual(pnl.operatingExpenses.totalExpensesMinor, 0);
      // Net Profit = ৳300 (30,000 poisha)
      assert.strictEqual(pnl.netProfitMinor, 30000);
    });

    it('Verifies Section 23 Expected Balance Sheet (Assets = Liabilities + Equity = ৳7,100)', async () => {
      const bs = await BalanceSheetReportService.generateReport(businessAId);

      // Assets: Cash ৳900 + AR ৳500 + Inventory ৳5,700 = ৳7,100 (710,000 poisha)
      const cashLine = bs.assets.currentAssets.find((a) => a.accountCode === '1000');
      const arLine = bs.assets.currentAssets.find((a) => a.accountCode === '1100');
      const invLine = bs.assets.currentAssets.find((a) => a.accountCode === '1200');

      assert.strictEqual(cashLine?.amountMinor, 90000); // ৳900
      assert.strictEqual(arLine?.amountMinor, 50000); // ৳500
      assert.strictEqual(invLine?.amountMinor, 570000); // ৳5,700
      assert.strictEqual(bs.assets.totalAssetsMinor, 710000); // ৳7,100

      // Liabilities: Accounts Payable = ৳800 (80,000 poisha)
      const apLine = bs.liabilities.currentLiabilities.find((a) => a.accountCode === '2000');
      assert.strictEqual(apLine?.amountMinor, 80000); // ৳800
      assert.strictEqual(bs.liabilities.totalLiabilitiesMinor, 80000); // ৳800

      // Equity: Capital ৳1,000 + Opening Balance Equity ৳5,000 + Current Earnings ৳300 = ৳6,300 (630,000 poisha)
      assert.strictEqual(bs.equity.currentPeriodEarningsMinor, 30000); // ৳300
      assert.strictEqual(bs.equity.totalEquityMinor, 630000); // ৳6,300

      // Total Liabilities + Equity = ৳800 + ৳6,300 = ৳7,100 (710,000 poisha)
      assert.strictEqual(bs.totalLiabilitiesAndEquityMinor, 710000); // ৳7,100
      assert.strictEqual(bs.isBalanced, true);
      assert.strictEqual(bs.discrepancyMinor, 0);
    });

    it('Verifies Section 23 Expected Cash Movement Report', async () => {
      const cm = await CashFlowReportService.generateReport(businessAId);

      // Opening Cash = ৳1,000
      assert.strictEqual(cm.openingCashMinor, 100000);
      // Inflow = +৳300 (Customer collection)
      assert.strictEqual(cm.inflows.totalInflowMinor, 30000);
      // Outflow = -৳400 (Supplier payment)
      assert.strictEqual(cm.outflows.totalOutflowMinor, 40000);
      // Net Cash Movement = -৳100
      assert.strictEqual(cm.netCashMovementMinor, -10000);
      // Closing Cash = ৳900
      assert.strictEqual(cm.closingCashMinor, 90000);
      // Reconciled with GL Cash
      assert.strictEqual(cm.reconciliation.isReconciled, true);
      assert.strictEqual(cm.reconciliation.glCashBalanceMinor, 90000);
    });

    it('Verifies Section 23 Expected Inventory, Receivables and Payables Subledgers', async () => {
      // 1. Inventory Report: Ending Qty = 110 kg, Ending Value = ৳5,700
      const invRep = await InventoryAnalyticsService.generateReport(businessAId);
      assert.strictEqual(invRep.summary.totalStockQuantity, 110);
      assert.strictEqual(invRep.summary.inventoryValuationMinor, 570000); // ৳5,700
      assert.strictEqual(invRep.summary.isReconciled, true);

      // 2. Customer Receivables Report: ৳500 due
      const recvRep = await ReceivablesReportService.generateReport(businessAId);
      assert.strictEqual(recvRep.totalReceivableMinor, 50000); // ৳500
      assert.strictEqual(recvRep.isReconciled, true);
      assert.strictEqual(recvRep.customers.length, 1);
      assert.strictEqual(recvRep.customers[0]?.displayName, 'Rahim Karim');

      // 3. Supplier Payables Report: ৳800 due
      const payRep = await PayablesReportService.generateReport(businessAId);
      assert.strictEqual(payRep.totalPayableMinor, 80000); // ৳800
      assert.strictEqual(payRep.isReconciled, true);
      assert.strictEqual(payRep.suppliers.length, 1);
      assert.strictEqual(payRep.suppliers[0]?.displayName, 'Bhai Bhai Agro');
    });

    it('Verifies Section 23 Expected Trial Balance Equality (Debits == Credits == ৳7,600)', async () => {
      const tb = await TrialBalanceReportService.generateReport(businessAId);

      // Debits: Cash ৳900 + AR ৳500 + Inventory ৳5,700 + COGS ৳500 = ৳7,600 (760,000 poisha)
      // Credits: AP ৳800 + Capital ৳1,000 + OB Equity ৳5,000 + Sales ৳800 = ৳7,600 (760,000 poisha)
      assert.strictEqual(tb.totalDebit, 760000); // ৳7,600
      assert.strictEqual(tb.totalCredit, 760000); // ৳7,600
      assert.strictEqual(tb.isBalanced, true);
    });

    it('Verifies Section 16 & 23 Comprehensive Reconciliation Service', async () => {
      const rec = await ReportReconciliationService.runReconciliation(businessAId);

      assert.strictEqual(rec.overallStatus, 'BALANCED');
      assert.strictEqual(rec.checks.length, 7);

      for (const chk of rec.checks) {
        assert.strictEqual(chk.isMatched, true, `Check ${chk.checkName} should match`);
        assert.strictEqual(chk.differenceMinor, 0, `Check ${chk.checkName} should have 0 difference`);
      }
    });
  });

  describe('2. General Ledger & Analytical Reporting Deep Dive', () => {
    it('GeneralLedgerReportService computes accurate running balances with prior opening', async () => {
      // Query GL for Cash on Hand (1000) for ALL_TIME
      const gl = await GeneralLedgerReportService.generateReport(businessAId, {
        accountCode: '1000',
        preset: ReportPeriodPreset.ALL_TIME
      });

      assert.strictEqual(gl.account.accountCode, '1000');
      // Opening was 0 at beginning of time
      assert.strictEqual(gl.openingBalanceMinor, 0);
      // Entries: +1,000 (Capital), +300 (Collection), -400 (Supplier Payment) -> ৳900 closing
      assert.strictEqual(gl.closingBalanceMinor, 90000); // ৳900
      assert.strictEqual(gl.totalDebitsMinor, 130000); // ৳1,300 debited
      assert.strictEqual(gl.totalCreditsMinor, 40000); // ৳400 credited
      assert.strictEqual(gl.entries.length, 3);
    });

    it('SalesAnalyticsService aggregates sales by product and payment type without double counting', async () => {
      const sa = await SalesAnalyticsService.generateReport(businessAId);

      assert.strictEqual(sa.summary.totalRevenueMinor, 80000); // ৳800
      assert.strictEqual(sa.summary.salesCount, 1);
      assert.strictEqual(sa.summary.creditSalesMinor, 80000);
      assert.strictEqual(sa.summary.cashSalesMinor, 0);
      assert.strictEqual(sa.summary.grossProfitMinor, 30000); // ৳300
      assert.strictEqual(sa.salesByProduct.length, 1);
      assert.strictEqual(sa.salesByProduct[0]?.productName, 'Miniket Rice');
      assert.strictEqual(sa.salesByProduct[0]?.quantitySold, 10);
    });

    it('PurchaseAnalyticsService aggregates purchases by supplier and product', async () => {
      const pa = await PurchaseAnalyticsService.generateReport(businessAId);

      assert.strictEqual(pa.summary.totalPurchasesMinor, 120000); // ৳1,200
      assert.strictEqual(pa.summary.creditPurchasesMinor, 120000);
      assert.strictEqual(pa.summary.inventoryPurchasesMinor, 120000);
      assert.strictEqual(pa.purchasesBySupplier.length, 1);
      assert.strictEqual(pa.purchasesBySupplier[0]?.supplierName, 'Bhai Bhai Agro');
    });

    it('OwnerDashboardService generates 12 key metrics in read-only mode without mutating DB', async () => {
      const dash = await OwnerDashboardService.generateSummary(businessAId);

      assert.strictEqual(dash.metrics.totalRevenueMinor, 80000); // ৳800
      assert.strictEqual(dash.metrics.totalExpensesMinor, 0);
      assert.strictEqual(dash.metrics.grossProfitMinor, 30000); // ৳300
      assert.strictEqual(dash.metrics.netProfitMinor, 30000); // ৳300
      assert.strictEqual(dash.metrics.cashBalanceMinor, 90000); // ৳900
      assert.strictEqual(dash.metrics.receivablesDueMinor, 50000); // ৳500
      assert.strictEqual(dash.metrics.payablesDueMinor, 80000); // ৳800
      assert.strictEqual(dash.metrics.inventoryValuationMinor, 570000); // ৳5,700
      assert.strictEqual(dash.topProducts.length, 1);
    });
  });

  describe('3. Edge Cases, Security & Export Handling', () => {
    it('Empty Business returns valid zero-imbalance financial statements', async () => {
      const pnl = await ProfitLossReportService.generateReport(emptyBusinessId);
      assert.strictEqual(pnl.netProfitMinor, 0);

      const bs = await BalanceSheetReportService.generateReport(emptyBusinessId);
      assert.strictEqual(bs.assets.totalAssetsMinor, 0);
      assert.strictEqual(bs.isBalanced, true);

      const tb = await TrialBalanceReportService.generateReport(emptyBusinessId);
      assert.strictEqual(tb.isBalanced, true);
      assert.strictEqual(tb.totalDebit, 0);
      assert.strictEqual(tb.totalCredit, 0);
    });

    it('Operating Expenses reduce Net Profit without altering Gross Profit', async () => {
      const cashAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      const expAcc = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '6000' });

      // Post ৳100 rent expense from Cash
      await AccountingService.postJournal({
        businessPublicId: businessAId,
        sourceType: JournalSourceType.EXPENSE,
        sourceReference: 'EXP-RENT-01',
        description: 'Office Shop Rent Payment',
        createdByUserPublicId: ownerUserAId,
        lines: [
          { accountPublicId: expAcc!.publicId, debitAmount: 10000, creditAmount: 0 },
          { accountPublicId: cashAcc!.publicId, debitAmount: 0, creditAmount: 10000 }
        ]
      });

      const pnl = await ProfitLossReportService.generateReport(businessAId);
      assert.strictEqual(pnl.grossProfitMinor, 30000); // Gross profit still ৳300
      assert.strictEqual(pnl.operatingExpenses.totalExpensesMinor, 10000); // ৳100
      assert.strictEqual(pnl.netProfitMinor, 20000); // Net profit now ৳200
    });

    it('Journal Reversal cleanly offsets original entry in financial reports', async () => {
      // Find the rent expense journal and reverse it
      const rentJournal = await JournalEntryModel.findOne({
        businessPublicId: businessAId,
        sourceReference: 'EXP-RENT-01'
      });
      assert.ok(rentJournal);

      await AccountingService.reverseJournal({
        businessPublicId: businessAId,
        originalJournalPublicId: rentJournal.publicId,
        reversalReason: 'Accidental duplicate rent recording',
        createdByUserPublicId: ownerUserAId
      });

      // P&L Net Profit should return to ৳300 and operating expenses to ৳0
      const pnl = await ProfitLossReportService.generateReport(businessAId);
      assert.strictEqual(pnl.operatingExpenses.totalExpensesMinor, 0);
      assert.strictEqual(pnl.netProfitMinor, 30000); // Back to ৳300
    });

    it('CSV Export produces UTF-8 BOM, sanitized cells against formula injection, and formatted BDT', () => {
      const maliciousName = '=SUM(A1:A10)';
      const sanitized = ReportExportService.sanitizeCsvCell(maliciousName);
      assert.strictEqual(sanitized, "'=SUM(A1:A10)");

      const testPnl = {
        period: { startDate: '2026-11-01', endDate: '2026-11-08' },
        revenue: {
          accounts: [{ accountCode: '4000', accountName: 'চাল বিক্রয়', formattedAmount: '800.00' }],
          totalRevenueMinor: 80000
        },
        costOfGoodsSold: {
          accounts: [{ accountCode: '5000', accountName: 'বিক্রিত পণ্যের ব্যয়', formattedAmount: '500.00' }],
          totalCogsMinor: 50000
        },
        grossProfitMinor: 30000,
        operatingExpenses: { accounts: [], totalExpensesMinor: 0 },
        netProfitMinor: 30000
      };

      const csv = ReportExportService.exportProfitLossToCsv(testPnl);
      // Asserts UTF-8 BOM is present for Excel Bengali support
      assert.ok(csv.startsWith('\uFEFF'));
      assert.ok(csv.includes('চাল বিক্রয়'));
      assert.ok(csv.includes('800.00'));
      assert.ok(csv.includes('300.00'));
    });
  });

  describe('4. REST API & RBAC Security Verification', () => {
    it('GET /reports/dashboard succeeds for Owner (HTTP 200)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/reports/dashboard`, {
        headers: {
          Authorization: `Bearer ${ownerTokenA}`
        }
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.metrics.totalRevenueMinor, 80000);
    });

    it('GET /reports/profit-loss supports format=csv export (HTTP 200, text/csv)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/reports/profit-loss?format=csv`, {
        headers: {
          Authorization: `Bearer ${ownerTokenA}`
        }
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.headers.get('content-type')?.includes('text/csv'));
      const buf = Buffer.from(await res.arrayBuffer());
      // Asserts raw UTF-8 BOM bytes 0xEF 0xBB 0xBF are emitted for Excel Bengali support
      assert.strictEqual(buf[0], 0xEF);
      assert.strictEqual(buf[1], 0xBB);
      assert.strictEqual(buf[2], 0xBF);
      const text = buf.toString('utf-8');
      assert.ok(text.includes('Revenue'));
    });

    it('Tenant Isolation: Owner B is forbidden from reading Business A reports (HTTP 403)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/reports/dashboard`, {
        headers: {
          Authorization: `Bearer ${ownerTokenB}`
        }
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.error.code, 'TENANT_ACCESS_DENIED');
    });

    it('RBAC Guard: Cashier is forbidden from Owner Dashboard & Financial Reports (HTTP 403)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/reports/dashboard`, {
        headers: {
          Authorization: `Bearer ${cashierTokenA}`
        }
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.error.code, 'INSUFFICIENT_PERMISSIONS');
    });

    it('Unauthenticated request is rejected with 401', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/reports/dashboard`);
      assert.strictEqual(res.status, 401);
      const body: any = await res.json();
      assert.strictEqual(body.error.code, 'UNAUTHORIZED');
    });

    it('GET /reports/reconciliation returns verified BALANCED status over HTTP (HTTP 200)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/reports/reconciliation`, {
        headers: {
          Authorization: `Bearer ${ownerTokenA}`
        }
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.overallStatus, 'BALANCED');
    });
  });
});
