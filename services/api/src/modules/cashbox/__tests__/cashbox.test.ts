import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { AccountingService } from '../../accounting/accounting.service';
import { ContactService } from '../../contacts/contact.service';
import { KhataService } from '../../khata/khata.service';
import { CashboxService } from '../cashbox.service';
import { CashSessionModel } from '../cash-session.model';
import { CashVoucherModel } from '../cash-voucher.model';
import { ExpenseCategoryModel } from '../expense-category.model';
import { AccountModel } from '../../accounting/account.model';
import { JournalEntryModel } from '../../accounting/journal-entry.model';
import { UserModel } from '../../auth/user.model';
import { SessionModel } from '../../auth/session.model';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import {
  CashSessionStatus,
  CashTransactionType,
  BusinessRole,
  ContactType
} from '@techytally/contracts';

describe('Cashbox & Daily Cash Management Engine Tests', () => {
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

    // 1. Setup Business A (Owner)
    const regA = await AuthService.register(
      {
        fullName: 'Owner Cashbox A',
        email: `cashbox_owner_a_${rand}@example.com`,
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
        name: 'Cashbox Store A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Dhaka, Bangladesh'
      },
      userADoc!
    );
    businessAId = bizA.business.id;
    cleanupBusinessIds.push(businessAId);

    // Cashier in Business A
    const regCashier = await AuthService.register(
      {
        fullName: 'Cashier Store A',
        email: `cashier_a_${rand}@example.com`,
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

    // Viewer in Business A
    const regViewer = await AuthService.register(
      {
        fullName: 'Viewer Store A',
        email: `viewer_a_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    viewerTokenA = regViewer.accessToken;
    viewerUserAId = regViewer.user.id;
    cleanupUserIds.push(viewerUserAId);

    const viewerDoc = await UserModel.findOne({ publicId: viewerUserAId });

    await BusinessMembershipModel.create({
      businessId: bizDocA!._id,
      businessPublicId: businessAId,
      userId: viewerDoc!._id,
      userPublicId: viewerUserAId,
      role: BusinessRole.VIEWER
    });

    // 2. Setup Business B (for Tenant Isolation testing)
    const regB = await AuthService.register(
      {
        fullName: 'Owner Cashbox B',
        email: `cashbox_owner_b_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerTokenB = regB.accessToken;
    ownerUserBId = regB.user.id;
    cleanupUserIds.push(ownerUserBId);

    const userBDoc = await UserModel.findOne({ publicId: ownerUserBId });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'Cashbox Store B',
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
    // Cleanup records
    for (const bId of cleanupBusinessIds) {
      await AccountModel.deleteMany({ businessPublicId: bId });
      await JournalEntryModel.deleteMany({ businessPublicId: bId });
      await CashSessionModel.deleteMany({ businessPublicId: bId });
      await CashVoucherModel.deleteMany({ businessPublicId: bId });
      await ExpenseCategoryModel.deleteMany({ businessPublicId: bId });
      await BusinessModel.deleteMany({ publicId: bId });
      await BusinessMembershipModel.deleteMany({ businessPublicId: bId });
    }
    for (const uId of cleanupUserIds) {
      await UserModel.deleteMany({ publicId: uId });
      await SessionModel.deleteMany({ userPublicId: uId });
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  describe('1. Canonical Accounts & Categories Provisioning', () => {
    it('provisions canonical accounts including Cash on Hand (1000) and Bank (1010)', async () => {
      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      assert.strictEqual(accounts.cashAccount.accountCode, '1000');
      assert.strictEqual(accounts.bankAccount.accountCode, '1010');
      assert.strictEqual(accounts.revenueAccount.accountCode, '4000');
      assert.strictEqual(accounts.expenseAccount.accountCode, '6000');
      assert.strictEqual(accounts.capitalAccount.accountCode, '3000');
      assert.strictEqual(accounts.drawingsAccount.accountCode, '3100');
    });

    it('provisions 8 default expense categories idempotently', async () => {
      const cats1 = await CashboxService.provisionDefaultExpenseCategories(businessAId);
      assert.strictEqual(cats1.length, 8);

      const cats2 = await CashboxService.provisionDefaultExpenseCategories(businessAId);
      assert.strictEqual(cats2.length, 8);

      const codes = cats2.map((c) => c.code);
      assert.ok(codes.includes('SNACKS'));
      assert.ok(codes.includes('UTILITIES'));
      assert.ok(codes.includes('RENT'));
    });
  });

  describe('2. Cash Drawer Session Lifecycle & Concurrency', () => {
    let openedSessionPublicId = '';

    it('opens a cash session successfully with counted opening balance', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/open`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          openingCountedPoisha: 100000, // ৳1,000 opening cash counted
          openingNotes: 'Morning drawer opening'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.session.status, CashSessionStatus.OPEN);
      assert.strictEqual(body.data.session.openingCountedPoisha, 100000);
      assert.strictEqual(body.data.session.openingLedgerPoisha, 0);
      assert.strictEqual(body.data.session.openingVariancePoisha, 100000);

      openedSessionPublicId = body.data.session.id;
    });

    it('rejects opening a second session when one is already active (Concurrency Guard)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/open`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          openingCountedPoisha: 50000
        })
      });

      assert.strictEqual(res.status, 409);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'ACTIVE_SESSION_EXISTS');
    });

    it('retrieves current session and summary via API', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/current`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.session.id, openedSessionPublicId);
      assert.strictEqual(body.data.session.status, 'OPEN');
    });

    it('closes session with counted physical balance and computes variance without phantom journals', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/${openedSessionPublicId}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          closingCountedPoisha: 99000, // counted ৳990 (shortage of ৳1,000 poisha compared to 100,000)
          closingNotes: 'Evening closing count',
          reconciliationNotes: '৳10 short unexplained'
        })
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.session.status, CashSessionStatus.RECONCILIATION_REQUIRED);
      assert.strictEqual(body.data.session.closingVariancePoisha, 99000); // 99000 counted - 0 ledger = 99000

      // Verify no phantom journal was created
      const journals = await JournalEntryModel.find({ businessPublicId: businessAId });
      assert.strictEqual(journals.length, 0);
    });

    it('rejects closing an already closed session', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/${openedSessionPublicId}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          closingCountedPoisha: 100000
        })
      });

      assert.strictEqual(res.status, 400);
      const body = (await res.json()) as any;
      assert.strictEqual(body.error.code, 'SESSION_ALREADY_CLOSED');
    });
  });

  describe('3. Financial Acceptance Scenario (Section 12)', () => {
    // Exact scenario from specification:
    // 1. Initial cash injection: ৳1,000 (100,000 poisha)
    // 2. Open Cashbox session with ৳1,000
    // 3. Customer collection: ৳600 (60,000 poisha)
    // 4. Petty cash expense: ৳200 (20,000 poisha)
    // 5. Expected ending cash: ৳1,400 (140,000 poisha)
    // 6. Declared physical count: ৳1,390 (139,000 poisha)
    // 7. Variance: -৳10 (-1,000 poisha)
    // 8. Verify no automatic adjustment journal, Khata collection reflected once, Trial balance balanced.

    let scenarioSessionId = '';
    let customerContactId = '';

    it('Step 1: Injects initial cash of ৳1,000 via Owner Capital deposit', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/capital/deposit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 100000, // ৳1,000
          description: 'Initial cash investment by owner'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.voucher.type, CashTransactionType.CAPITAL_DEPOSIT);
      assert.strictEqual(body.data.voucher.amountPoisha, 100000);

      // Verify GL balance for Cash on Hand (1000) is now 100,000 poisha
      const summary = await CashboxService.getCashboxSummary(businessAId);
      assert.strictEqual(summary.currentCashBalancePoisha, 100000);
    });

    it('Step 2: Opens Cashbox session with counted ৳1,000', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/open`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          openingCountedPoisha: 100000,
          openingNotes: 'Day start count matches ledger'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.session.openingLedgerPoisha, 100000);
      assert.strictEqual(body.data.session.openingCountedPoisha, 100000);
      assert.strictEqual(body.data.session.openingVariancePoisha, 0); // Perfect opening match!

      scenarioSessionId = body.data.session.id;
    });

    it('Step 3: Khata customer collection of ৳600 (reflected automatically in Cashbox)', async () => {
      // Create customer contact
      const contact = await ContactService.createContact(
        businessAId,
        {
          name: 'Rahim Traders',
          phone: '01711223344',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );
      customerContactId = contact.id;

      // First create receivable of ৳1,000 credit sale
      await KhataService.recordCreditSale(
        businessAId,
        {
          contactId: customerContactId,
          amountMinor: 100000,
          description: 'Wholesale goods'
        },
        ownerUserAId
      );

      // Collect ৳600 (60,000 poisha) in Cash
      const collection = await KhataService.recordCustomerCollection(
        businessAId,
        {
          contactId: customerContactId,
          amountMinor: 60000,
          paymentMethod: 'CASH',
          description: 'Partial payment received in cash'
        },
        ownerUserAId
      );

      assert.ok(collection.id);

      // Verify Cashbox ledger reflects ৳1,000 + ৳600 = ৳1,600 (160,000 poisha)
      const summary = await CashboxService.getCashboxSummary(businessAId);
      assert.strictEqual(summary.currentCashBalancePoisha, 160000);
      assert.strictEqual(summary.todayInflowPoisha, 160000);
    });

    it('Step 4: Records petty cash expense of ৳200 (20,000 poisha)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 20000,
          description: 'Office tea and refreshments',
          categoryCode: 'SNACKS',
          payeeName: 'Local Tea Stall'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.voucher.type, CashTransactionType.EXPENSE);
      assert.strictEqual(body.data.voucher.amountPoisha, 20000);

      // Verify Cashbox ledger is now ৳1,600 - ৳200 = ৳1,400 (140,000 poisha)
      const summary = await CashboxService.getCashboxSummary(businessAId);
      assert.strictEqual(summary.currentCashBalancePoisha, 140000);
      assert.strictEqual(summary.todayOutflowPoisha, 20000);
      assert.strictEqual(summary.todayNetCashflowPoisha, 140000);
    });

    it('Step 5 & 6 & 7: Closes session with counted ৳1,390, verifying variance -৳10', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/sessions/${scenarioSessionId}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          closingCountedPoisha: 139000, // ৳1,390 declared
          closingNotes: 'Evening closing count completed',
          reconciliationNotes: '৳10 shortage investigated'
        })
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.session.status, CashSessionStatus.RECONCILIATION_REQUIRED);
      assert.strictEqual(body.data.session.closingLedgerPoisha, 140000); // Expected ৳1,400
      assert.strictEqual(body.data.session.closingCountedPoisha, 139000); // Counted ৳1,390
      assert.strictEqual(body.data.session.closingVariancePoisha, -1000); // Exactly -৳10 variance!
    });

    it('Step 8: Verifies no automatic phantom balancing journal and Trial Balance is intact', async () => {
      // 1. Check GL cash balance is STILL 140,000 poisha (not artificially modified by session close)
      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      const cashBalance = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);
      assert.strictEqual(cashBalance.netBalance, 140000);

      // 2. Check Trial Balance
      const trialBalance = await AccountingService.getTrialBalance(businessAId);
      assert.strictEqual(trialBalance.isBalanced, true);
      assert.strictEqual(trialBalance.totalDebit, trialBalance.totalCredit);

      // 3. Check transactions list contains both Khata collection and Cash expense without duplicates
      const txs = await CashboxService.getCashTransactions(businessAId);
      assert.strictEqual(txs.total, 3); // 1 deposit (1000), 1 customer payment (600), 1 cash expense (200)

      const types = txs.items.map((i) => i.transactionType);
      assert.ok(types.includes(CashTransactionType.CAPITAL_DEPOSIT));
      assert.ok(types.includes(CashTransactionType.KHATA_COLLECTION));
      assert.ok(types.includes(CashTransactionType.EXPENSE));
    });
  });

  describe('4. Direct Cash Income, Drawings & Bank Transfers', () => {
    it('records direct cash income (DR Cash 1000, CR Revenue 4000)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/income`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 50000, // ৳500
          description: 'Direct counter cash sale',
          payerName: 'Walk-in Customer'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.voucher.type, CashTransactionType.INCOME);
      assert.strictEqual(body.data.voucher.amountPoisha, 50000);

      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      const cashBalance = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);
      assert.strictEqual(cashBalance.netBalance, 190000); // 140,000 + 50,000
    });

    it('records owner cash withdrawal / drawings (DR Drawings 3100, CR Cash 1000)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/capital/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 30000, // ৳300
          description: 'Owner family expense withdrawal'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.voucher.type, CashTransactionType.CAPITAL_WITHDRAWAL);
      assert.strictEqual(body.data.voucher.amountPoisha, 30000);

      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      const cashBalance = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);
      assert.strictEqual(cashBalance.netBalance, 160000); // 190,000 - 30,000
    });

    it('records CASH_TO_BANK deposit transfer (DR Bank 1010, CR Cash 1000)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/transfers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          direction: 'CASH_TO_BANK',
          amountPoisha: 60000, // ৳600
          description: 'Deposit cash to City Bank account',
          referenceNumber: 'DEP-9901'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.voucher.type, CashTransactionType.TRANSFER_OUT);

      // Check Cash is reduced by ৳600, Bank is increased by ৳600
      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      const cashBal = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);
      const bankBal = await AccountingService.getAccountBalance(businessAId, accounts.bankAccount.publicId);
      assert.strictEqual(cashBal.netBalance, 100000); // 160,000 - 60,000
      assert.strictEqual(bankBal.netBalance, 60000);
    });

    it('records BANK_TO_CASH withdrawal transfer (DR Cash 1000, CR Bank 1010)', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/transfers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          direction: 'BANK_TO_CASH',
          amountPoisha: 20000, // ৳200
          description: 'ATM cash withdrawal for register change',
          referenceNumber: 'ATM-1102'
        })
      });

      assert.strictEqual(res.status, 201);
      const body = (await res.json()) as any;
      assert.strictEqual(body.data.voucher.type, CashTransactionType.TRANSFER_IN);

      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      const cashBal = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);
      const bankBal = await AccountingService.getAccountBalance(businessAId, accounts.bankAccount.publicId);
      assert.strictEqual(cashBal.netBalance, 120000); // 100,000 + 20,000
      assert.strictEqual(bankBal.netBalance, 40000); // 60,000 - 20,000
    });
  });

  describe('5. Transaction Reversals & Immutability', () => {
    it('reverses a cash expense voucher producing an immutable compensating journal', async () => {
      // 1. Create an erroneous expense voucher
      const expRes = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 15000, // ৳150
          description: 'Erroneous courier fee',
          categoryCode: 'TRANSPORT'
        })
      });
      const expBody = (await expRes.json()) as any;
      const voucherId = expBody.data.voucher.publicId;

      const accounts = await CashboxService.resolveCanonicalAccounts(businessAId);
      const preRevBal = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);

      // 2. Reverse the voucher
      const revRes = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/vouchers/${voucherId}/reverse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          reason: 'Duplicate courier payment entry'
        })
      });

      assert.strictEqual(revRes.status, 200);
      const revBody = (await revRes.json()) as any;
      assert.strictEqual(revBody.success, true);
      assert.strictEqual(revBody.data.voucher.isReversed, true);
      assert.strictEqual(revBody.data.voucher.reversalReason, 'Duplicate courier payment entry');

      // 3. Verify Cash on Hand is restored by exactly 15,000 poisha
      const postRevBal = await AccountingService.getAccountBalance(businessAId, accounts.cashAccount.publicId);
      assert.strictEqual(postRevBal.netBalance, preRevBal.netBalance + 15000);
    });

    it('rejects reversing an already reversed voucher', async () => {
      const voucher = await CashVoucherModel.findOne({ businessPublicId: businessAId, isReversed: true });
      assert.ok(voucher);

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/vouchers/${voucher.publicId}/reverse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          reason: 'Attempting second reversal'
        })
      });

      assert.strictEqual(res.status, 400);
      const body = (await res.json()) as any;
      assert.strictEqual(body.error.code, 'ALREADY_REVERSED');
    });
  });

  describe('6. Role-Based Access Control (RBAC) & Tenant Isolation', () => {
    it('allows Cashier to post cash expense and read summary', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/summary`, {
        headers: { Authorization: `Bearer ${cashierTokenA}` }
      });
      assert.strictEqual(res.status, 200);

      const postRes = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 5000,
          description: 'Stationery purchase by cashier',
          categoryCode: 'SUPPLIES'
        })
      });
      assert.strictEqual(postRes.status, 201);
    });

    it('forbids Cashier from reversing a transaction (CASHBOX_REVERSE restricted)', async () => {
      const voucher = await CashVoucherModel.findOne({ businessPublicId: businessAId, isReversed: false });
      assert.ok(voucher);

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/vouchers/${voucher.publicId}/reverse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cashierTokenA}`
        },
        body: JSON.stringify({
          reason: 'Cashier trying to reverse'
        })
      });

      assert.strictEqual(res.status, 403);
    });

    it('allows Viewer to read summary but forbids posting income', async () => {
      const getRes = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/summary`, {
        headers: { Authorization: `Bearer ${viewerTokenA}` }
      });
      assert.strictEqual(getRes.status, 200);

      const postRes = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/income`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerTokenA}`
        },
        body: JSON.stringify({
          amountPoisha: 10000,
          description: 'Viewer attempting income'
        })
      });
      assert.strictEqual(postRes.status, 403);
    });

    it('strictly isolates Business A cash transactions from Business B (Tenant Isolation)', async () => {
      // Query Business B cash transactions using Business B owner token
      const resB = await fetch(`${baseUrl}/businesses/${businessBId}/cashbox/transactions`, {
        headers: { Authorization: `Bearer ${ownerTokenB}` }
      });
      assert.strictEqual(resB.status, 200);
      const bodyB = (await resB.json()) as any;
      assert.strictEqual(bodyB.data.total, 0); // Completely 0 transactions for Business B!

      // Attempt accessing Business A using Business B owner token
      const leakRes = await fetch(`${baseUrl}/businesses/${businessAId}/cashbox/summary`, {
        headers: { Authorization: `Bearer ${ownerTokenB}` }
      });
      assert.strictEqual(leakRes.status, 403); // Forbidden cross-tenant access!
    });
  });
});
