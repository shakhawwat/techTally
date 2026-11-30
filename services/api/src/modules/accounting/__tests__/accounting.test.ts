import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { AccountingService } from '../accounting.service';
import { AccountModel } from '../account.model';
import { JournalEntryModel } from '../journal-entry.model';
import { UserModel } from '../../auth/user.model';
import { SessionModel } from '../../auth/session.model';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import {
  AccountType,
  NormalBalanceSide,
  JournalSourceType,
  JournalStatus
} from '@techytally/contracts';

describe('Double-Entry Accounting Core Engine & Scenarios', () => {
  let server: Server;
  let baseUrl: string;

  let ownerToken = '';
  let ownerUserPublicId = '';
  let businessAPublicId = '';

  let userBToken = '';
  let userBUserPublicId = '';
  let businessBPublicId = '';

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

    // 1. Register Owner for Business A
    const regA = await AuthService.register(
      {
        fullName: 'Accounting Owner A',
        email: `acc_owner_a_${Date.now()}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerToken = regA.accessToken;
    ownerUserPublicId = regA.user.id;
    cleanupUserIds.push(ownerUserPublicId);

    const userADoc = await UserModel.findOne({ publicId: ownerUserPublicId });
    const bizA = await BusinessService.createBusiness(
      {
        name: 'Dhaka Accounting Store A',
        businessType: 'RETAIL'
      },
      userADoc!
    );
    businessAPublicId = bizA.business.id;
    cleanupBusinessIds.push(businessAPublicId);

    // 2. Register User B and Business B for Tenant Isolation testing
    const regB = await AuthService.register(
      {
        fullName: 'Tenant B User',
        email: `acc_owner_b_${Date.now()}@example.com`,
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    userBToken = regB.accessToken;
    userBUserPublicId = regB.user.id;
    cleanupUserIds.push(userBUserPublicId);

    const userBDoc = await UserModel.findOne({ publicId: userBUserPublicId });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'Chittagong Store B',
        businessType: 'WHOLESALE'
      },
      userBDoc!
    );
    businessBPublicId = bizB.business.id;
    cleanupBusinessIds.push(businessBPublicId);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    // Clean up created test data
    if (cleanupBusinessIds.length > 0) {
      await AccountModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
      await JournalEntryModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
      await BusinessMembershipModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
      await BusinessModel.deleteMany({ publicId: { $in: cleanupBusinessIds } });
    }
    if (cleanupUserIds.length > 0) {
      await SessionModel.deleteMany({ userPublicId: { $in: cleanupUserIds } });
      await UserModel.deleteMany({ publicId: { $in: cleanupUserIds } });
    }

    await disconnectRedis();
    await disconnectDatabase();
  });

  it('provisions starter chart of accounts idempotently upon business creation', async () => {
    const accounts = await AccountModel.find({ businessPublicId: businessAPublicId }).sort({
      accountCode: 1
    });

    assert.strictEqual(accounts.length, 15, 'Should provision exactly 15 starter accounts');

    const arAccount = accounts.find((a) => a.accountCode === '1100');
    assert.ok(arAccount);
    assert.strictEqual(arAccount.name, 'Accounts Receivable');
    assert.strictEqual(arAccount.accountType, AccountType.ASSET);
    assert.strictEqual(arAccount.normalBalance, NormalBalanceSide.DEBIT);

    // Re-running provisioning should be completely idempotent (no duplicates created)
    const reprovisioned = await AccountingService.provisionDefaultAccounts(businessAPublicId);
    assert.strictEqual(reprovisioned.length, 15);
  });

  it('Scenario A: Credit Sale — Customer buys ৳1,000 on credit', async () => {
    // Debit: Accounts Receivable (1100) ৳1,000.00 (100000 poisha)
    // Credit: Sales Revenue (4000) ৳1,000.00 (100000 poisha)
    const arAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1100' });
    const revAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '4000' });

    assert.ok(arAcc && revAcc);

    const journal = await AccountingService.postJournal({
      businessPublicId: businessAPublicId,
      sourceType: JournalSourceType.SALE,
      sourceReference: 'INV-1001',
      description: 'Credit Sale of merchandise to customer',
      createdByUserPublicId: ownerUserPublicId,
      lines: [
        {
          accountPublicId: arAcc.publicId,
          debitAmount: 100000,
          creditAmount: 0,
          contactPublicId: 'cus_synth_001'
        },
        {
          accountPublicId: revAcc.publicId,
          debitAmount: 0,
          creditAmount: 100000
        }
      ]
    });

    assert.strictEqual(journal.status, JournalStatus.POSTED);
    assert.strictEqual(journal.entryNumber, 1);
    assert.strictEqual(journal.totalDebit, 100000);
    assert.strictEqual(journal.totalCredit, 100000);

    // Verify balances:
    // Accounts Receivable net balance must be ৳1,000.00 (100000 poisha)
    const arBal = await AccountingService.getAccountBalance(businessAPublicId, arAcc.publicId);
    assert.strictEqual(arBal.netBalance, 100000);
    assert.strictEqual(arBal.totalDebit, 100000);
    assert.strictEqual(arBal.totalCredit, 0);

    // Revenue net balance must be ৳1,000.00 (100000 poisha)
    const revBal = await AccountingService.getAccountBalance(businessAPublicId, revAcc.publicId);
    assert.strictEqual(revBal.netBalance, 100000);
    assert.strictEqual(revBal.totalCredit, 100000);
    assert.strictEqual(revBal.totalDebit, 0);

    // Cash on Hand (1000) must not have increased
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });
    const cashBal = await AccountingService.getAccountBalance(businessAPublicId, cashAcc!.publicId);
    assert.strictEqual(cashBal.netBalance, 0);
  });

  it('Scenario B: Customer Collection — Customer pays ৳600 against credit', async () => {
    // Debit: Cash on Hand (1000) ৳600.00 (60000 poisha)
    // Credit: Accounts Receivable (1100) ৳600.00 (60000 poisha)
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });
    const arAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1100' });

    assert.ok(cashAcc && arAcc);

    const journal = await AccountingService.postJournal({
      businessPublicId: businessAPublicId,
      sourceType: JournalSourceType.PAYMENT_RECEIVED,
      sourceReference: 'RCPT-501',
      description: 'Partial customer payment received in cash',
      createdByUserPublicId: ownerUserPublicId,
      lines: [
        {
          accountPublicId: cashAcc.publicId,
          debitAmount: 60000,
          creditAmount: 0
        },
        {
          accountPublicId: arAcc.publicId,
          debitAmount: 0,
          creditAmount: 60000,
          contactPublicId: 'cus_synth_001'
        }
      ]
    });

    assert.strictEqual(journal.status, JournalStatus.POSTED);
    assert.strictEqual(journal.entryNumber, 2);

    // Cash increased by ৳600.00
    const cashBal = await AccountingService.getAccountBalance(businessAPublicId, cashAcc.publicId);
    assert.strictEqual(cashBal.netBalance, 60000);

    // Accounts Receivable remaining balance: 1000 - 600 = ৳400.00 (40000 poisha)
    const arBal = await AccountingService.getAccountBalance(businessAPublicId, arAcc.publicId);
    assert.strictEqual(arBal.netBalance, 40000);
    assert.strictEqual(arBal.totalDebit, 100000);
    assert.strictEqual(arBal.totalCredit, 60000);

    // Sales Revenue was NOT counted twice (still ৳1,000.00)
    const revAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '4000' });
    const revBal = await AccountingService.getAccountBalance(businessAPublicId, revAcc!.publicId);
    assert.strictEqual(revBal.netBalance, 100000);
  });

  it('Scenario C: Expense Payment — Business pays rent of ৳200', async () => {
    // Debit: Operating Expenses (6000) ৳200.00 (20000 poisha)
    // Credit: Cash on Hand (1000) ৳200.00 (20000 poisha)
    const expAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '6000' });
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });

    assert.ok(expAcc && cashAcc);

    const journal = await AccountingService.postJournal({
      businessPublicId: businessAPublicId,
      sourceType: JournalSourceType.EXPENSE,
      sourceReference: 'EXP-RENT-NOV',
      description: 'Store space monthly rent payment',
      createdByUserPublicId: ownerUserPublicId,
      lines: [
        {
          accountPublicId: expAcc.publicId,
          debitAmount: 20000,
          creditAmount: 0
        },
        {
          accountPublicId: cashAcc.publicId,
          debitAmount: 0,
          creditAmount: 20000
        }
      ]
    });

    assert.strictEqual(journal.status, JournalStatus.POSTED);
    assert.strictEqual(journal.entryNumber, 3);

    // Expense balance is now ৳200.00 (20000 poisha)
    const expBal = await AccountingService.getAccountBalance(businessAPublicId, expAcc.publicId);
    assert.strictEqual(expBal.netBalance, 20000);

    // Cash decreased: 600 - 200 = ৳400.00 (40000 poisha)
    const cashBal = await AccountingService.getAccountBalance(businessAPublicId, cashAcc.publicId);
    assert.strictEqual(cashBal.netBalance, 40000);
  });

  it('Scenario D: Owner Deposit — Owner deposits ৳2,000 capital', async () => {
    // Debit: Cash on Hand (1000) ৳2,000.00 (200000 poisha)
    // Credit: Owner Capital (3000) ৳2,000.00 (200000 poisha)
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });
    const capAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '3000' });

    assert.ok(cashAcc && capAcc);

    const journal = await AccountingService.postJournal({
      businessPublicId: businessAPublicId,
      sourceType: JournalSourceType.OWNER_EQUITY,
      sourceReference: 'CAP-DEP-01',
      description: 'Owner initial cash infusion',
      createdByUserPublicId: ownerUserPublicId,
      lines: [
        {
          accountPublicId: cashAcc.publicId,
          debitAmount: 200000,
          creditAmount: 0
        },
        {
          accountPublicId: capAcc.publicId,
          debitAmount: 0,
          creditAmount: 200000
        }
      ]
    });

    assert.strictEqual(journal.status, JournalStatus.POSTED);
    assert.strictEqual(journal.entryNumber, 4);

    // Cash increased: 400 + 2000 = ৳2,400.00 (240000 poisha)
    const cashBal = await AccountingService.getAccountBalance(businessAPublicId, cashAcc.publicId);
    assert.strictEqual(cashBal.netBalance, 240000);

    // Owner Capital increased: ৳2,000.00 (200000 poisha)
    const capBal = await AccountingService.getAccountBalance(businessAPublicId, capAcc.publicId);
    assert.strictEqual(capBal.netBalance, 200000);

    // Sales Revenue was NOT increased (still ৳1,000.00)
    const revAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '4000' });
    const revBal = await AccountingService.getAccountBalance(businessAPublicId, revAcc!.publicId);
    assert.strictEqual(revBal.netBalance, 100000);
  });

  it('Scenario E: Reversal — Reverse previously posted rent expense', async () => {
    // Retrieve rent expense journal entry (entry #3)
    const rentJournal = await JournalEntryModel.findOne({
      businessPublicId: businessAPublicId,
      sourceReference: 'EXP-RENT-NOV'
    });
    assert.ok(rentJournal);

    const expAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '6000' });
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });

    // Reverse rent journal
    const reversal = await AccountingService.reverseJournal({
      businessPublicId: businessAPublicId,
      originalJournalPublicId: rentJournal.publicId,
      reversalReason: 'Duplicate voucher entered in error by cashier',
      createdByUserPublicId: ownerUserPublicId
    });

    assert.strictEqual(reversal.status, JournalStatus.POSTED);
    assert.strictEqual(reversal.sourceType, JournalSourceType.REVERSAL);
    assert.strictEqual(reversal.reversalOfJournalId, rentJournal.publicId);

    // Original journal remains unchanged and marked REVERSED
    const updatedOriginal = await JournalEntryModel.findOne({ publicId: rentJournal.publicId });
    assert.strictEqual(updatedOriginal?.status, JournalStatus.REVERSED);
    assert.strictEqual(updatedOriginal?.reversedByJournalPublicId, reversal.id);

    // Balances return to prior values:
    // Expense returns to ৳0.00
    const expBal = await AccountingService.getAccountBalance(businessAPublicId, expAcc!.publicId);
    assert.strictEqual(expBal.netBalance, 0);

    // Cash returns to 2400 + 200 = ৳2,600.00 (260000 poisha)
    const cashBal = await AccountingService.getAccountBalance(businessAPublicId, cashAcc!.publicId);
    assert.strictEqual(cashBal.netBalance, 260000);

    // Repeating reversal must fail (duplicate reversal prevention)
    await assert.rejects(
      () =>
        AccountingService.reverseJournal({
          businessPublicId: businessAPublicId,
          originalJournalPublicId: rentJournal.publicId,
          reversalReason: 'Attempt duplicate reversal',
          createdByUserPublicId: ownerUserPublicId
        }),
      /ALREADY_REVERSED/
    );
  });

  it('Scenario F: Invalid Posting — Rejects unbalanced debit/credit amounts', async () => {
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });
    const revAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '4000' });

    await assert.rejects(
      () =>
        AccountingService.postJournal({
          businessPublicId: businessAPublicId,
          sourceType: JournalSourceType.SALE,
          sourceReference: 'INV-UNBALANCED',
          description: 'Unbalanced entry attempt',
          createdByUserPublicId: ownerUserPublicId,
          lines: [
            {
              accountPublicId: cashAcc!.publicId,
              debitAmount: 50000, // ৳500.00
              creditAmount: 0
            },
            {
              accountPublicId: revAcc!.publicId,
              debitAmount: 0,
              creditAmount: 40000 // ৳400.00 (imbalance of ৳100.00)
            }
          ]
        }),
      /UNBALANCED_JOURNAL_ENTRY/
    );

    // Verify nothing persisted
    const check = await JournalEntryModel.findOne({ sourceReference: 'INV-UNBALANCED' });
    assert.strictEqual(check, null);
  });

  it('Scenario G: Duplicate & Concurrent Idempotent Posting', async () => {
    const cashAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1000' });
    const revAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '4000' });

    const idempotencyKey = `idem_${Date.now()}`;
    const command = {
      businessPublicId: businessAPublicId,
      sourceType: JournalSourceType.SALE,
      sourceReference: 'INV-IDEMPOTENT-01',
      description: 'Idempotency test sale',
      createdByUserPublicId: ownerUserPublicId,
      idempotencyKey,
      lines: [
        {
          accountPublicId: cashAcc!.publicId,
          debitAmount: 15000,
          creditAmount: 0
        },
        {
          accountPublicId: revAcc!.publicId,
          debitAmount: 0,
          creditAmount: 15000
        }
      ]
    };

    // Run two identical requests concurrently
    const [result1, result2] = await Promise.all([
      AccountingService.postJournal(command),
      AccountingService.postJournal(command)
    ]);

    // Both should return the same journal public ID
    assert.strictEqual(result1.id, result2.id);

    // Total database entries created with this idempotency key must be exactly 1
    const count = await JournalEntryModel.countDocuments({
      businessPublicId: businessAPublicId,
      idempotencyKey
    });
    assert.strictEqual(count, 1);

    // Modifying payload with same idempotency key must fail with IDEMPOTENCY_CONFLICT
    await assert.rejects(
      () =>
        AccountingService.postJournal({
          ...command,
          description: 'Tampered description with same idempotency key'
        }),
      /IDEMPOTENCY_CONFLICT/
    );
  });

  it('Scenario H: Tenant Isolation — Prevents cross-business account reference', async () => {
    // Attempt to post a journal in Business A that references an account belonging to Business B
    const bizBAccount = await AccountModel.findOne({
      businessPublicId: businessBPublicId,
      accountCode: '1000'
    });
    const bizAAccount = await AccountModel.findOne({
      businessPublicId: businessAPublicId,
      accountCode: '4000'
    });

    assert.ok(bizBAccount && bizAAccount);

    await assert.rejects(
      () =>
        AccountingService.postJournal({
          businessPublicId: businessAPublicId,
          sourceType: JournalSourceType.SALE,
          sourceReference: 'INV-CROSS-TENANT',
          description: 'Malicious cross-tenant posting attempt',
          createdByUserPublicId: ownerUserPublicId,
          lines: [
            {
              accountPublicId: bizBAccount.publicId, // BELONGS TO BUSINESS B!
              debitAmount: 10000,
              creditAmount: 0
            },
            {
              accountPublicId: bizAAccount.publicId,
              debitAmount: 0,
              creditAmount: 10000
            }
          ]
        }),
      /TENANT_ACCOUNT_MISMATCH/
    );

    const check = await JournalEntryModel.findOne({ sourceReference: 'INV-CROSS-TENANT' });
    assert.strictEqual(check, null);
  });

  it('Trial Balance: Generates complete, verified zero-imbalance trial balance', async () => {
    const trial = await AccountingService.getTrialBalance(businessAPublicId);

    assert.strictEqual(trial.businessId, businessAPublicId);
    assert.strictEqual(trial.isBalanced, true, 'Trial balance total debits must equal total credits');
    assert.strictEqual(trial.totalDebit, trial.totalCredit);
    assert.ok(trial.entries.length > 0);
  });

  describe('Accounting HTTP Endpoints & RBAC Security', () => {
    it('GET /accounting/accounts returns accounts for authorized tenant only', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAPublicId}/accounting/accounts`, {
        headers: { Authorization: `Bearer ${ownerToken}` }
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.ok(Array.isArray(body.data.accounts));
      assert.ok(body.data.accounts.every((a: any) => a.businessId === businessAPublicId));
    });

    it('GET /accounting/accounts/:accountId/balance returns real-time balance', async () => {
      const arAcc = await AccountModel.findOne({ businessPublicId: businessAPublicId, accountCode: '1100' });
      assert.ok(arAcc);

      const res = await fetch(
        `${baseUrl}/businesses/${businessAPublicId}/accounting/accounts/${arAcc.publicId}/balance`,
        {
          headers: { Authorization: `Bearer ${ownerToken}` }
        }
      );

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.balance.accountCode, '1100');
      assert.strictEqual(body.data.balance.netBalance, 40000); // ৳400.00
    });

    it('GET /accounting/trial-balance returns trial balance with isBalanced: true', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAPublicId}/accounting/trial-balance`, {
        headers: { Authorization: `Bearer ${ownerToken}` }
      });

      assert.strictEqual(res.status, 200);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.trialBalance.isBalanced, true);
      assert.strictEqual(body.data.trialBalance.totalDebit, body.data.trialBalance.totalCredit);
    });

    it('Tenant Security: Rejects User B accessing Business A accounting data with 403', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAPublicId}/accounting/accounts`, {
        headers: { Authorization: `Bearer ${userBToken}` }
      });

      assert.strictEqual(res.status, 403);
      const body = (await res.json()) as any;
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'TENANT_ACCESS_DENIED');
    });

    it('Authentication Security: Rejects unauthenticated requests with 401', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAPublicId}/accounting/accounts`);
      assert.strictEqual(res.status, 401);
    });
  });
});
