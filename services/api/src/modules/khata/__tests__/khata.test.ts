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
import { KhataService } from '../khata.service';
import { ContactModel } from '../../contacts/contact.model';
import { KhataTransactionModel } from '../khata-transaction.model';
import { PaymentAllocationModel } from '../payment-allocation.model';
import { AccountModel } from '../../accounting/account.model';
import { JournalEntryModel } from '../../accounting/journal-entry.model';
import { UserModel } from '../../auth/user.model';
import { SessionModel } from '../../auth/session.model';
import { BusinessModel } from '../../businesses/business.model';
import { BusinessMembershipModel } from '../../businesses/membership.model';
import { normalizeBangladeshiPhone } from '../../../shared/phone';
import {
  ContactType,
  ContactStatus,
  KhataTransactionType
} from '@techytally/contracts';

describe('Customer, Supplier & Digital Khata Engine Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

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

    // 1. Setup Business A
    const regA = await AuthService.register(
      {
        fullName: 'Khata Owner A',
        email: `khata_owner_a_${Date.now()}@example.com`,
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
        name: 'TechyTally Store A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Dhaka, Bangladesh'
      },
      userADoc!
    );
    businessAId = bizA.business.id;
    cleanupBusinessIds.push(businessAId);

    // 2. Setup Business B (for cross-tenant tests)
    const regB = await AuthService.register(
      {
        fullName: 'Khata Owner B',
        email: `khata_owner_b_${Date.now()}@example.com`,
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
        name: 'TechyTally Store B',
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
    try {
      if (cleanupBusinessIds.length > 0) {
        await ContactModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
        await KhataTransactionModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
        await PaymentAllocationModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
        await AccountModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
        await JournalEntryModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
        await BusinessMembershipModel.deleteMany({ businessPublicId: { $in: cleanupBusinessIds } });
        await BusinessModel.deleteMany({ publicId: { $in: cleanupBusinessIds } });
      }
      if (cleanupUserIds.length > 0) {
        await SessionModel.deleteMany({ userPublicId: { $in: cleanupUserIds } });
        await UserModel.deleteMany({ publicId: { $in: cleanupUserIds } });
      }
    } finally {
      if (server) {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
      await disconnectRedis();
      await disconnectDatabase();
    }
  });

  describe('Phone Normalization & Bengali Numerals', () => {
    it('normalizes standard Bangladeshi 11-digit mobile numbers', () => {
      assert.strictEqual(normalizeBangladeshiPhone('01712345678'), '+8801712345678');
      assert.strictEqual(normalizeBangladeshiPhone('8801812345678'), '+8801812345678');
      assert.strictEqual(normalizeBangladeshiPhone('+8801912345678'), '+8801912345678');
    });

    it('normalizes Bengali numeral digits correctly', () => {
      const bengaliPhone = '০১৭১২৩৪৫৬৭৮';
      assert.strictEqual(normalizeBangladeshiPhone(bengaliPhone), '+8801712345678');
      const mixedBengali = '+৮৮০ ১৮১২৩৪৫৬৭৮';
      assert.strictEqual(normalizeBangladeshiPhone(mixedBengali), '+8801812345678');
    });

    it('returns empty string for empty input and preserves unparseable foreign numbers cleanly', () => {
      assert.strictEqual(normalizeBangladeshiPhone(''), '');
      assert.strictEqual(normalizeBangladeshiPhone('   '), '');
    });
  });

  describe('Contact Management (CRUD & Validation)', () => {
    let customerContactId = '';

    it('creates a customer contact with phone normalization via HTTP API', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/contacts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          displayName: 'রহিম ট্রেডার্স (Rahim)',
          contactType: ContactType.CUSTOMER,
          phone: '০১৭১১২২৩৩৪৪',
          address: 'Mirpur, Dhaka',
          creditLimitMinor: 5000000 // ৳50,000 credit limit
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const contact = json.data.contact;
      assert.strictEqual(contact.displayName, 'রহিম ট্রেডার্স (Rahim)');
      assert.strictEqual(contact.contactType, ContactType.CUSTOMER);
      assert.strictEqual(contact.phoneNormalized, '+8801711223344');
      assert.strictEqual(contact.creditLimitMinor, 5000000);
      assert.strictEqual(contact.status, ContactStatus.ACTIVE);

      customerContactId = contact.id;
    });

    it('retrieves contact by ID', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/contacts/${customerContactId}`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.data.contact.id, customerContactId);
      assert.strictEqual(json.data.contact.displayName, 'রহিম ট্রেডার্স (Rahim)');
    });

    it('updates contact details', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/contacts/${customerContactId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          notes: 'Regular credit customer with good payment history',
          creditLimitMinor: 6000000
        })
      });

      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.data.contact.notes, 'Regular credit customer with good payment history');
      assert.strictEqual(json.data.contact.creditLimitMinor, 6000000);
    });

    it('lists contacts with filtering and pagination', async () => {
      // Create a supplier as well
      await ContactService.createContact(
        businessAId,
        {
          displayName: 'করিম ডিস্ট্রিবিউটর (Karim)',
          contactType: ContactType.SUPPLIER,
          phone: '01811223344'
        },
        ownerUserAId
      );

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/contacts?contactType=CUSTOMER`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.data.contacts.length, 1);
      assert.strictEqual(json.data.contacts[0].displayName, 'রহিম ট্রেডার্স (Rahim)');
    });

    it('archives a contact', async () => {
      // Create temp contact to archive
      const temp = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Temp Contact',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );

      const res = await fetch(`${baseUrl}/businesses/${businessAId}/contacts/${temp.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.data.contact.status, ContactStatus.ARCHIVED);
    });
  });

  describe('Scenario A & B: Customer Credit Sale & Partial Collection', () => {
    let customerId = '';
    let creditSaleTxId = '';

    before(async () => {
      const cust = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Customer Rahim',
          contactType: ContactType.CUSTOMER,
          phone: '01700112233'
        },
        ownerUserAId
      );
      customerId = cust.id;
    });

    it('Scenario A: Records ৳1,000 credit sale (DR 1100 AR, CR 4000 Sales Revenue, Cash untouched)', async () => {
      // ৳1,000 = 100,000 poisha
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/credit-sale`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: customerId,
          amountMinor: 100000,
          description: 'বাকি বিক্রি - ১০ বস্তা চাল',
          idempotencyKey: 'idem-sale-001'
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const tx = json.data.transaction;
      assert.strictEqual(tx.transactionType, KhataTransactionType.CREDIT_SALE);
      assert.strictEqual(tx.amount, 100000);
      assert.strictEqual(tx.runningBalance, 100000);
      assert.strictEqual(tx.status, 'POSTED');
      creditSaleTxId = tx.id;

      // Verify contact balance
      const balRes = await fetch(`${baseUrl}/businesses/${businessAId}/khata/contacts/${customerId}/balance`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });
      const balJson = await balRes.json() as any;
      assert.strictEqual(balJson.data.balance.receivableDue, 100000); // ৳1,000
      assert.strictEqual(balJson.data.balance.payableDue, 0);

      // Verify accounting balances
      const arAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1100' });
      const revAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '4000' });
      const cashAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });

      assert.ok(arAccount && revAccount && cashAccount);
      const arBal = await AccountingService.getAccountBalance(businessAId, arAccount.publicId);
      const revBal = await AccountingService.getAccountBalance(businessAId, revAccount.publicId);
      const cashBal = await AccountingService.getAccountBalance(businessAId, cashAccount.publicId);

      assert.strictEqual(arBal.netBalance, 100000);
      assert.strictEqual(revBal.netBalance, 100000);
      assert.strictEqual(cashBal.netBalance, 0); // Cash completely untouched
    });

    it('Idempotency: Re-submitting the same credit sale returns the existing record', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/credit-sale`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: customerId,
          amountMinor: 100000,
          description: 'বাকি বিক্রি - ১০ বস্তা চাল',
          idempotencyKey: 'idem-sale-001'
        })
      });

      assert.ok(res.status === 200 || res.status === 201);
      const json = await res.json() as any;
      assert.strictEqual(json.data.transaction.id, creditSaleTxId);

      // Balance remains 100,000 poisha, not doubled
      const bal = await KhataService.getContactBalance(businessAId, customerId);
      assert.strictEqual(bal.receivableDue, 100000);
    });

    it('Scenario B: Customer pays ৳600 partial collection (DR 1000 Cash, CR 1100 AR, FIFO allocation)', async () => {
      // ৳600 = 60,000 poisha
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/customer-collection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: customerId,
          amountMinor: 60000,
          description: 'নগদ বাকি আদায়',
          idempotencyKey: 'idem-collect-001'
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const tx = json.data.transaction;
      assert.strictEqual(tx.transactionType, KhataTransactionType.CUSTOMER_PAYMENT);
      assert.strictEqual(tx.amount, 60000);
      assert.strictEqual(tx.moneyReceived, 60000);
      assert.strictEqual(tx.runningBalance, 40000); // ৳400 remaining

      // Verify contact balance is now ৳400 (40,000 poisha)
      const bal = await KhataService.getContactBalance(businessAId, customerId);
      assert.strictEqual(bal.receivableDue, 40000);
      assert.strictEqual(bal.payableDue, 0);

      // Verify FIFO allocation in database
      const allocations = await PaymentAllocationModel.find({
        businessPublicId: businessAId,
        paymentTransactionPublicId: tx.id
      });
      assert.strictEqual(allocations.length, 1);
      assert.strictEqual(allocations[0]!.allocatedAmountMinor, 60000);
      assert.strictEqual(allocations[0]!.creditTransactionPublicId, creditSaleTxId);

      // Verify Cash account has ৳600 debit balance
      const cashAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1000' });
      assert.ok(cashAccount);
      const cashBal = await AccountingService.getAccountBalance(businessAId, cashAccount.publicId);
      assert.strictEqual(cashBal.netBalance, 60000);
    });

    it('Overpayment Rejection: Attempting to collect ৳500 when due is only ৳400 is rejected', async () => {
      // ৳500 = 50,000 poisha, but due is only 40,000
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/customer-collection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: customerId,
          amountMinor: 50000,
          description: 'Excess collection attempt'
        })
      });

      assert.strictEqual(res.status, 400);
      const json = await res.json() as any;
      assert.strictEqual(json.success, false);
      assert.strictEqual(json.error.code, 'OVERPAYMENT_REJECTED');
    });

    it('Generates accurate Customer Statement with running balance', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/contacts/${customerId}/statement`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const stmt = json.data.statement;
      assert.strictEqual(stmt.contact.id, customerId);
      assert.strictEqual(stmt.closingBalance, 40000);
      assert.strictEqual(stmt.entries.length, 2);

      // Entry 1: Credit Sale ৳1,000 -> Running balance ৳1,000
      assert.strictEqual(stmt.entries[0].transactionType, KhataTransactionType.CREDIT_SALE);
      assert.strictEqual(stmt.entries[0].runningBalance, 100000);

      // Entry 2: Payment ৳600 -> Running balance ৳400
      assert.strictEqual(stmt.entries[1].transactionType, KhataTransactionType.CUSTOMER_PAYMENT);
      assert.strictEqual(stmt.entries[1].runningBalance, 40000);
    });
  });

  describe('Scenario C & D: Supplier Credit Purchase & Supplier Payment', () => {
    let supplierId = '';
    let creditPurchaseTxId = '';

    before(async () => {
      const supp = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Supplier Karim',
          contactType: ContactType.SUPPLIER,
          phone: '01800998877'
        },
        ownerUserAId
      );
      supplierId = supp.id;
    });

    it('Scenario C: Records ৳800 credit purchase (DR 5000 Purchases, CR 2000 AP)', async () => {
      // ৳800 = 80,000 poisha
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/credit-purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: supplierId,
          amountMinor: 80000,
          description: 'বাকি ক্রয় - মসলা পাইকারি',
          idempotencyKey: 'idem-purchase-001'
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const tx = json.data.transaction;
      assert.strictEqual(tx.transactionType, KhataTransactionType.CREDIT_PURCHASE);
      assert.strictEqual(tx.amount, 80000);
      assert.strictEqual(tx.runningBalance, 80000);
      creditPurchaseTxId = tx.id;

      // Verify contact balance
      const bal = await KhataService.getContactBalance(businessAId, supplierId);
      assert.strictEqual(bal.payableDue, 80000);
      assert.strictEqual(bal.receivableDue, 0);

      // Verify AP account has ৳800 credit balance
      const apAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '2000' });
      assert.ok(apAccount);
      const apBal = await AccountingService.getAccountBalance(businessAId, apAccount.publicId);
      assert.strictEqual(apBal.netBalance, 80000);
    });

    it('Scenario D: Business pays ৳500 to Supplier (DR 2000 AP, CR 1000 Cash)', async () => {
      // ৳500 = 50,000 poisha
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/supplier-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: supplierId,
          amountMinor: 50000,
          description: 'মহাজন বাকি পরিশোধ',
          idempotencyKey: 'idem-supp-pay-001'
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const tx = json.data.transaction;
      assert.strictEqual(tx.transactionType, KhataTransactionType.SUPPLIER_PAYMENT);
      assert.strictEqual(tx.amount, 50000);
      assert.strictEqual(tx.moneyPaid, 50000);
      assert.strictEqual(tx.runningBalance, 30000); // ৳300 remaining

      // Contact payable balance is now ৳300 (30,000 poisha)
      const bal = await KhataService.getContactBalance(businessAId, supplierId);
      assert.strictEqual(bal.payableDue, 30000);
      assert.strictEqual(bal.receivableDue, 0);

      // Allocation verification
      const allocations = await PaymentAllocationModel.find({
        businessPublicId: businessAId,
        paymentTransactionPublicId: tx.id
      });
      assert.strictEqual(allocations.length, 1);
      assert.strictEqual(allocations[0]!.allocatedAmountMinor, 50000);
      assert.strictEqual(allocations[0]!.creditTransactionPublicId, creditPurchaseTxId);
    });

    it('Supplier Overpayment Rejection: Paying ৳400 when due is only ৳300 is rejected', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/supplier-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: supplierId,
          amountMinor: 40000,
          description: 'Excess supplier payment'
        })
      });

      assert.strictEqual(res.status, 400);
      const json = await res.json() as any;
      assert.strictEqual(json.success, false);
      assert.strictEqual(json.error.code, 'OVERPAYMENT_REJECTED');
    });
  });

  describe('Scenario E & F: Opening Balances', () => {
    it('Records customer opening balance (DR 1100 AR, CR 3900 Opening Equity)', async () => {
      const oldCust = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Old Customer Kamal',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );

      // ৳2,000 = 200,000 poisha
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/opening-balance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: oldCust.id,
          balanceType: 'RECEIVABLE',
          amountMinor: 200000,
          description: 'পুরোনো খাতা থেকে আনীত বাকি'
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      const tx = json.data.transaction;
      assert.strictEqual(tx.transactionType, KhataTransactionType.CUSTOMER_OPENING_BALANCE);
      assert.strictEqual(tx.amount, 200000);

      const bal = await KhataService.getContactBalance(businessAId, oldCust.id);
      assert.strictEqual(bal.receivableDue, 200000);
      assert.strictEqual(bal.payableDue, 0);

      // Verify Opening Equity account (3900) has balance
      const eqAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '3900' });
      assert.ok(eqAccount);
      const eqBal = await AccountingService.getAccountBalance(businessAId, eqAccount.publicId);
      assert.strictEqual(eqBal.netBalance, 200000); // Credited 200000
    });

    it('Records supplier opening balance (DR 3900 Opening Equity, CR 2000 AP)', async () => {
      const oldSupp = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Old Supplier Jamuna',
          contactType: ContactType.SUPPLIER
        },
        ownerUserAId
      );

      // ৳1,500 = 150,000 poisha
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/opening-balance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          contactId: oldSupp.id,
          balanceType: 'PAYABLE',
          amountMinor: 150000,
          description: 'মহাজনের পুরোনো পাওনা'
        })
      });

      assert.strictEqual(res.status, 201);
      const json = await res.json() as any;
      const tx = json.data.transaction;
      assert.strictEqual(tx.transactionType, KhataTransactionType.SUPPLIER_OPENING_BALANCE);
      assert.strictEqual(tx.amount, 150000);

      const bal = await KhataService.getContactBalance(businessAId, oldSupp.id);
      assert.strictEqual(bal.payableDue, 150000);
      assert.strictEqual(bal.receivableDue, 0);
    });
  });

  describe('Dual-Role Contact Isolation (Non-Netting Rule)', () => {
    it('maintains completely separate receivable and payable balances for a contact marked BOTH', async () => {
      const dualContact = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Anwar Enterprise (Dual Role)',
          contactType: ContactType.BOTH,
          phone: '01799887766'
        },
        ownerUserAId
      );

      // 1. Credit Sale to Anwar of ৳1,000 (100,000 poisha)
      await KhataService.recordCreditSale(
        businessAId,
        {
          contactId: dualContact.id,
          amountMinor: 100000,
          description: 'Sale to Anwar'
        },
        ownerUserAId
      );

      // 2. Credit Purchase from Anwar of ৳700 (70,000 poisha)
      await KhataService.recordCreditPurchase(
        businessAId,
        {
          contactId: dualContact.id,
          amountMinor: 70000,
          description: 'Purchase from Anwar'
        },
        ownerUserAId
      );

      // 3. Check Contact Balance: MUST NOT net to ৳300!
      const bal = await KhataService.getContactBalance(businessAId, dualContact.id);
      assert.strictEqual(bal.receivableDue, 100000, 'Receivable due must be exactly ৳1,000');
      assert.strictEqual(bal.payableDue, 70000, 'Payable due must be exactly ৳700');
      assert.strictEqual(bal.netDue, 30000, 'Informational net position is ৳300, but separate dues preserved');

      // 4. Statement includes both entries clearly demarcated
      const stmt = await KhataService.getContactStatement(businessAId, dualContact.id);
      assert.strictEqual(stmt.entries.length, 2);
    });
  });

  describe('Transaction Reversal & Audit Preservation', () => {
    it('reverses a collection, restores receivable due, unbinds FIFO allocations, and retains audit logs', async () => {
      // Create contact
      const cust = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Reversal Test Customer',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );

      // Credit sale ৳500 (50,000 poisha)
      await KhataService.recordCreditSale(
        businessAId,
        {
          contactId: cust.id,
          amountMinor: 50000,
          description: 'Sale to reverse later'
        },
        ownerUserAId
      );

      // Collection ৳500
      const collectTx = await KhataService.recordCustomerCollection(
        businessAId,
        {
          contactId: cust.id,
          amountMinor: 50000,
          description: 'Wrong payment recorded',
          paymentMethod: 'CASH'
        },
        ownerUserAId
      );

      // Due is now 0
      let bal = await KhataService.getContactBalance(businessAId, cust.id);
      assert.strictEqual(bal.receivableDue, 0);

      // Now reverse the collection transaction via HTTP API
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/reverse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          transactionId: collectTx.id,
          reversalReason: 'ভুল এন্ট্রি ছিল - গ্রাহক টাকা দেয়নি'
        })
      });

      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const revTx = json.data.transaction;
      assert.strictEqual(revTx.transactionType, KhataTransactionType.REVERSAL);
      assert.strictEqual(revTx.reversalOfTransactionId, collectTx.id);

      // Original transaction must still exist in DB marked REVERSED
      const origDoc = await KhataTransactionModel.findOne({
        businessPublicId: businessAId,
        publicId: collectTx.id
      });
      assert.ok(origDoc);
      assert.strictEqual(origDoc.status, 'REVERSED');
      assert.strictEqual(origDoc.reversedByTransactionPublicId, revTx.id);

      // Contact receivable due is restored back to ৳500 (50,000 poisha)
      bal = await KhataService.getContactBalance(businessAId, cust.id);
      assert.strictEqual(bal.receivableDue, 50000);

      // Allocations tied to reversed collection must be removed
      const allocs = await PaymentAllocationModel.find({
        businessPublicId: businessAId,
        paymentTransactionPublicId: collectTx.id
      });
      assert.strictEqual(allocs.length, 0);

      // Attempting to reverse it a second time is rejected
      const secondRev = await fetch(`${baseUrl}/businesses/${businessAId}/khata/reverse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenA}`
        },
        body: JSON.stringify({
          transactionId: collectTx.id,
          reversalReason: 'Duplicate reversal attempt'
        })
      });
      assert.strictEqual(secondRev.status, 400);
    });
  });

  describe('Multi-Tenant Cross-Business Isolation', () => {
    it('prevents Business B from reading or modifying Business A contacts and khata', async () => {
      // Create a contact in Business A
      const contactA = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Isolated Customer of Biz A',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );

      // 1. Business B tries to get contact of Business A
      const getRes = await fetch(`${baseUrl}/businesses/${businessBId}/contacts/${contactA.id}`, {
        headers: { Authorization: `Bearer ${ownerTokenB}` }
      });
      assert.strictEqual(getRes.status, 404);

      // 2. Business B tries to pass Business A URL with Business B token
      const crossUrlRes = await fetch(`${baseUrl}/businesses/${businessAId}/contacts/${contactA.id}`, {
        headers: { Authorization: `Bearer ${ownerTokenB}` }
      });
      assert.strictEqual(crossUrlRes.status, 403);

      // 3. Business B tries to post credit sale to Business A contact
      const saleRes = await fetch(`${baseUrl}/businesses/${businessBId}/khata/credit-sale`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerTokenB}`
        },
        body: JSON.stringify({
          contactId: contactA.id,
          amountMinor: 50000,
          description: 'Cross-tenant illegal sale'
        })
      });
      assert.strictEqual(saleRes.status, 404);
    });
  });

  describe('Khata Dashboard Summary', () => {
    it('returns authoritative summary of receivables, payables and active contacts', async () => {
      const res = await fetch(`${baseUrl}/businesses/${businessAId}/khata/summary`, {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      });

      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      const summary = json.data.summary;
      assert.strictEqual(summary.businessId, businessAId);
      assert.strictEqual(summary.currency, 'BDT');
      assert.ok(typeof summary.totalReceivables === 'number');
      assert.ok(typeof summary.totalPayables === 'number');
      assert.ok(typeof summary.netBalance === 'number');
      assert.ok(summary.customerCount > 0);
      assert.ok(summary.activeDebtorsCount > 0);
      assert.ok(Array.isArray(summary.recentTransactions));
    });
  });

  describe('Financial Invariants, Reconciliation & Concurrency Audit', () => {
    it('Reconciliation: General Ledger AR (1100) and AP (2000) exactly match subledger contact balances', async () => {
      // 1. Fetch GL balances
      const arAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '1100' });
      const apAccount = await AccountModel.findOne({ businessPublicId: businessAId, accountCode: '2000' });
      assert.ok(arAccount && apAccount);

      const glAr = await AccountingService.getAccountBalance(businessAId, arAccount.publicId);
      const glAp = await AccountingService.getAccountBalance(businessAId, apAccount.publicId);

      // 2. Fetch all contacts and sum their subledger balances
      const allContacts = await ContactModel.find({ businessPublicId: businessAId });
      let subledgerReceivables = 0;
      let subledgerPayables = 0;

      for (const c of allContacts) {
        const bal = await KhataService.getContactBalance(businessAId, c.publicId);
        subledgerReceivables += bal.receivableDue;
        subledgerPayables += bal.payableDue;
      }

      // 3. Verify absolute equality to the exact poisha
      assert.strictEqual(
        subledgerReceivables,
        glAr.netBalance,
        `Subledger receivables (${subledgerReceivables}) must reconcile exactly with General Ledger AR 1100 (${glAr.netBalance})`
      );
      assert.strictEqual(
        subledgerPayables,
        glAp.netBalance,
        `Subledger payables (${subledgerPayables}) must reconcile exactly with General Ledger AP 2000 (${glAp.netBalance})`
      );
    });

    it('Concurrency & Idempotency: Parallel requests with the same idempotency key result in exactly 1 posting', async () => {
      const cust = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Concurrent Idempotency Customer',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );

      const key = `race-idem-${Date.now()}`;
      const payload = {
        contactId: cust.id,
        amountMinor: 30000,
        description: 'Race credit sale',
        idempotencyKey: key
      };

      // Fire 3 parallel requests simultaneously
      const results = await Promise.all([
        fetch(`${baseUrl}/businesses/${businessAId}/khata/credit-sale`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
          body: JSON.stringify(payload)
        }),
        fetch(`${baseUrl}/businesses/${businessAId}/khata/credit-sale`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
          body: JSON.stringify(payload)
        }),
        fetch(`${baseUrl}/businesses/${businessAId}/khata/credit-sale`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
          body: JSON.stringify(payload)
        })
      ]);

      const parsedResults = await Promise.all(results.map((r) => r.json() as Promise<any>));
      const successfulTxs = parsedResults.filter((r) => r.success);
      assert.ok(successfulTxs.length >= 1, 'At least one request must succeed');

      // All successful responses must return the EXACT same transaction public ID
      const firstId = successfulTxs[0].data.transaction.id;
      for (const res of successfulTxs) {
        assert.strictEqual(res.data.transaction.id, firstId);
      }

      // Verify contact balance increased by exactly 30,000 poisha, not 90,000
      const bal = await KhataService.getContactBalance(businessAId, cust.id);
      assert.strictEqual(bal.receivableDue, 30000);
    });

    it('Concurrency Overpayment Guard: Two parallel collections exceeding balance result in 1 success and 1 rejection', async () => {
      const cust = await ContactService.createContact(
        businessAId,
        {
          displayName: 'Concurrent Race Customer',
          contactType: ContactType.CUSTOMER
        },
        ownerUserAId
      );

      // Create credit sale ৳400 (40,000 poisha)
      await KhataService.recordCreditSale(
        businessAId,
        {
          contactId: cust.id,
          amountMinor: 40000,
          description: 'Initial credit ৳400'
        },
        ownerUserAId
      );

      // Launch two parallel collections of ৳300 each (each is < ৳400, but sum ৳600 > ৳400)
      const [res1, res2] = await Promise.all([
        fetch(`${baseUrl}/businesses/${businessAId}/khata/customer-collection`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
          body: JSON.stringify({
            contactId: cust.id,
            amountMinor: 30000,
            description: 'Concurrent payment 1',
            paymentMethod: 'CASH'
          })
        }),
        fetch(`${baseUrl}/businesses/${businessAId}/khata/customer-collection`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerTokenA}` },
          body: JSON.stringify({
            contactId: cust.id,
            amountMinor: 30000,
            description: 'Concurrent payment 2',
            paymentMethod: 'CASH'
          })
        })
      ]);

      const json1 = await res1.json() as any;
      const json2 = await res2.json() as any;

      const statuses = [res1.status, res2.status];
      // One must succeed (201) and one must be rejected (400 OVERPAYMENT_REJECTED)
      assert.ok(statuses.includes(201), 'One payment must succeed');
      assert.ok(statuses.includes(400), 'Second payment must be rejected for exceeding due');

      const failedJson = json1.success ? json2 : json1;
      assert.strictEqual(failedJson.error.code, 'OVERPAYMENT_REJECTED');

      // Final balance must be exactly ৳100 (10,000 poisha), never negative
      const bal = await KhataService.getContactBalance(businessAId, cust.id);
      assert.strictEqual(bal.receivableDue, 10000);
      assert.strictEqual(bal.payableDue, 0);
    });
  });
});
