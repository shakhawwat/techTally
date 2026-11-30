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
import { ContactType, CashSessionStatus } from '@techytally/contracts';

describe('Real End-to-End Financial Acceptance Test (Section 17)', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserIdA = '';
  let businessIdA = '';

  let ownerTokenB = '';
  let ownerUserIdB = '';
  let businessIdB = '';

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

    // 1. Register test user
    const regA = await AuthService.register(
      {
        fullName: 'E2E Test Owner',
        email: `e2e_cashbox_owner_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn',
      },
      {}
    );
    ownerTokenA = regA.accessToken;
    ownerUserIdA = regA.user.id;
    cleanupUserIds.push(ownerUserIdA);

    // 2. Create test business A
    const userADoc = await UserModel.findOne({ publicId: ownerUserIdA });
    const bizA = await BusinessService.createBusiness(
      {
        name: 'E2E Grocery Store',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Dhaka',
      },
      userADoc!
    );
    businessIdA = bizA.business.id;
    cleanupBusinessIds.push(businessIdA);

    // Business B for isolation test
    const regB = await AuthService.register(
      {
        fullName: 'E2E Owner B',
        email: `e2e_cashbox_owner_b_${rand}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn',
      },
      {}
    );
    ownerTokenB = regB.accessToken;
    ownerUserIdB = regB.user.id;
    cleanupUserIds.push(ownerUserIdB);

    const userBDoc = await UserModel.findOne({ publicId: ownerUserIdB });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'E2E Business B',
        businessType: 'WHOLESALE',
        currency: 'BDT',
        address: 'Chittagong',
      },
      userBDoc!
    );
    businessIdB = bizB.business.id;
    cleanupBusinessIds.push(businessIdB);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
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

  it('executes full 13-step financial acceptance workflow', async () => {
    // 3. Initialize valid accounts
    const accounts = await CashboxService.resolveCanonicalAccounts(businessIdA);
    assert.strictEqual(accounts.cashAccount.accountCode, '1000');
    assert.strictEqual(accounts.revenueAccount.accountCode, '4000');

    // 4. Post owner cash deposit of ৳1,000 (100,000 poisha)
    const depRes = await fetch(`${baseUrl}/businesses/${businessIdA}/cashbox/capital/deposit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`,
      },
      body: JSON.stringify({
        amountPoisha: 100000,
        description: 'Initial cash investment by owner',
      }),
    });
    assert.strictEqual(depRes.status, 201);
    const depBody = (await depRes.json()) as any;
    assert.strictEqual(depBody.success, true);

    // 5. Post customer cash collection of ৳600 against established receivable
    const contact = await ContactService.createContact(
      businessIdA,
      {
        name: 'Kalam Customer',
        phone: '01711223344',
        contactType: ContactType.CUSTOMER,
      },
      ownerUserIdA
    );

    // Record credit sale of ৳1,000 first
    await KhataService.recordCreditSale(
      businessIdA,
      {
        contactId: contact.id,
        amountMinor: 100000,
        description: 'Store goods on credit',
      },
      ownerUserIdA
    );

    // Customer pays ৳600 in cash
    const coll = await KhataService.recordCustomerCollection(
      businessIdA,
      {
        contactId: contact.id,
        amountMinor: 60000,
        paymentMethod: 'CASH',
        description: 'Customer payment received in cash',
      },
      ownerUserIdA
    );
    assert.ok(coll.id);

    // 6. Post cash expense of ৳200 (20,000 poisha)
    const expRes = await fetch(`${baseUrl}/businesses/${businessIdA}/cashbox/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`,
      },
      body: JSON.stringify({
        amountPoisha: 20000,
        categoryCode: 'SNACKS',
        description: 'Tea and biscuits',
        payeeName: 'Local Stall',
      }),
    });
    assert.strictEqual(expRes.status, 201);

    // 7. Verify expected cash balance: ৳1,000 + ৳600 - ৳200 = ৳1,400 (140,000 poisha)
    const summary = await CashboxService.getCashboxSummary(businessIdA);
    assert.strictEqual(summary.currentCashBalancePoisha, 140000);
    assert.strictEqual(summary.todayInflowPoisha, 160000);
    assert.strictEqual(summary.todayOutflowPoisha, 20000);
    assert.strictEqual(summary.todayNetCashflowPoisha, 140000);

    // 8. Open cash drawer session with ৳1,000 opening count
    const openRes = await fetch(`${baseUrl}/businesses/${businessIdA}/cashbox/sessions/open`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`,
      },
      body: JSON.stringify({
        openingCountedPoisha: 100000,
        openingNotes: 'Shift start count',
      }),
    });
    assert.strictEqual(openRes.status, 201);
    const openBody = (await openRes.json()) as any;
    const sessionId = openBody.data.session.id;

    // 9. Count physical cash ৳1,390 and close session
    const closeRes = await fetch(`${baseUrl}/businesses/${businessIdA}/cashbox/sessions/${sessionId}/close`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`,
      },
      body: JSON.stringify({
        closingCountedPoisha: 139000, // ৳1,390
        closingNotes: 'Shift end reconciliation',
        reconciliationNotes: 'Shortage of ৳10 unexplained',
      }),
    });
    assert.strictEqual(closeRes.status, 200);
    const closeBody = (await closeRes.json()) as any;

    // 10. Verify shortage ৳10 (-1,000 poisha)
    assert.strictEqual(closeBody.data.session.closingLedgerPoisha, 140000);
    assert.strictEqual(closeBody.data.session.closingCountedPoisha, 139000);
    assert.strictEqual(closeBody.data.session.closingVariancePoisha, -1000);
    assert.strictEqual(closeBody.data.session.status, CashSessionStatus.RECONCILIATION_REQUIRED);

    // 11. Verify journal and Cashbox agreement
    const cashAccountBalance = await AccountingService.getAccountBalance(businessIdA, accounts.cashAccount.publicId);
    assert.strictEqual(cashAccountBalance.netBalance, 140000);
    assert.strictEqual(summary.currentCashBalancePoisha, cashAccountBalance.netBalance);

    // 12. Verify no duplicate posting
    const txs = await CashboxService.getCashTransactions(businessIdA);
    assert.strictEqual(txs.total, 3); // exactly 1 deposit, 1 collection, 1 expense

    // 13. Verify business isolation
    const isolationRes = await fetch(`${baseUrl}/businesses/${businessIdB}/cashbox/summary`, {
      headers: { Authorization: `Bearer ${ownerTokenB}` },
    });
    assert.strictEqual(isolationRes.status, 200);
    const bodyB = (await isolationRes.json()) as any;
    assert.strictEqual(bodyB.data.currentCashBalancePoisha, 0);

    const txsB = await CashboxService.getCashTransactions(businessIdB);
    assert.strictEqual(txsB.total, 0); // zero cross-tenant contamination

    const summaryB = await CashboxService.getCashboxSummary(businessIdB);
    assert.strictEqual(summaryB.currentCashBalancePoisha, 0);
  });
});
