import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { createApp } from '../../../app';
import http from 'node:http';

describe('Phase 01 / Step 03: Section 10 E2E Verification Workflow', () => {
  let server: http.Server;
  let baseUrl: string;
  let ownerToken: string;
  let businessId: string;
  let customerId: string;
  let supplierId: string;
  let bothContactId: string;

  before(async () => {
    await connectDatabase();
    await connectRedis();
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as any;
        baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectRedis();
    await disconnectDatabase();
  });

  async function apiRequest(path: string, options: any = {}): Promise<{ status: number; ok: boolean; body: any }> {
    const url = `${baseUrl}${path}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {}),
      ...(businessId ? { 'x-business-id': businessId } : {}),
      ...options.headers,
    };
    const res = await fetch(url, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, body: json };
  }

  test('Step 01: Fresh User Registration and Auth Token Generation', async () => {
    const email = `khata_e2e_${Date.now()}@techytally.com`;
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        email,
        password: 'Password123!',
        fullName: 'Haji Mokbul Hossain',
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.data.accessToken);
    ownerToken = res.body.data.accessToken;
  });

  test('Step 02: Onboard Business Workspace (Mokbul Store)', async () => {
    const res = await apiRequest('/businesses', {
      method: 'POST',
      body: {
        name: 'Mokbul General Store',
        businessType: 'RETAIL',
        currency: 'BDT',
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.data.business.id);
    businessId = res.body.data.business.id;
  });

  test('Step 03: Create Customer Contact (Rahim Enterprise) with Bengali Phone Digits', async () => {
    const res = await apiRequest(`/businesses/${businessId}/contacts`, {
      method: 'POST',
      body: {
        name: 'Rahim Enterprise',
        contactType: 'CUSTOMER',
        phone: '০১৭২২৩৩৪৪৫৫',
        address: 'Chawkbazar, Dhaka',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.name, 'Rahim Enterprise');
    // Bengali digits normalized to +8801722334455 in phoneNormalized
    assert.equal(res.body.data.phoneNormalized, '+8801722334455');
    customerId = res.body.data.id;
    assert.ok(customerId.startsWith('cnt_'));
  });

  test('Step 04: Create Supplier Contact (Kalam Paper Depot)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/contacts`, {
      method: 'POST',
      body: {
        name: 'Kalam Paper Depot',
        contactType: 'SUPPLIER',
        phone: '01811223344',
        address: 'Banglabazar, Dhaka',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.name, 'Kalam Paper Depot');
    supplierId = res.body.data.id;
    assert.ok(supplierId.startsWith('cnt_'));
  });

  test('Step 05: Create BOTH Contact (Haji Brothers Trading)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/contacts`, {
      method: 'POST',
      body: {
        name: 'Haji Brothers Trading',
        contactType: 'BOTH',
        phone: '01911223344',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.contactType, 'BOTH');
    bothContactId = res.body.data.id;
    assert.ok(bothContactId.startsWith('cnt_'));
  });

  test('Step 06: Record Customer Credit Sale (৳1,000.00 = 100,000 poisha)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/credit-sales`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `sale-${Date.now()}` },
      body: {
        contactId: customerId,
        amountMinor: 100000,
        reference: 'BILL-001',
        description: 'Stationery and ink supplies',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.transaction.amount, 100000);
    assert.equal(res.body.data.transaction.runningBalance, 100000);

    // Verify contact balance
    const balRes = await apiRequest(`/businesses/${businessId}/khata/contacts/${customerId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.data.balance.receivableDue, 100000);
  });

  test('Step 07: Record Partial Customer Collection (৳600.00 = 60,000 poisha)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/collections`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `coll-${Date.now()}` },
      body: {
        contactId: customerId,
        amountMinor: 60000,
        paymentMethod: 'CASH',
        reference: 'RCPT-001',
        description: 'Partial cash collection',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.transaction.amount, 60000);

    // Outstanding due becomes 400 BDT (40,000 poisha)
    const balRes = await apiRequest(`/businesses/${businessId}/khata/contacts/${customerId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.data.balance.receivableDue, 40000);
  });

  test('Step 08: Customer Overpayment Guard (Attempt ৳500 when due is ৳400 -> Rejection)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/collections`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `coll-over-${Date.now()}` },
      body: {
        contactId: customerId,
        amountMinor: 50000,
        paymentMethod: 'CASH',
        description: 'Overpayment attempt',
      },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.code === 'OVERPAYMENT_REJECTED' || res.body.error.code === 'OVERPAYMENT_NOT_PERMITTED');
  });

  test('Step 09: Record Supplier Credit Purchase (৳800.00 = 80,000 poisha)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/credit-purchases`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `purc-${Date.now()}` },
      body: {
        contactId: supplierId,
        amountMinor: 80000,
        reference: 'PUR-001',
        description: 'A4 paper bundle supplies',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.transaction.amount, 80000);

    const balRes = await apiRequest(`/businesses/${businessId}/khata/contacts/${supplierId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.data.balance.payableDue, 80000);
  });

  test('Step 10: Record Supplier Payment (৳500.00 = 50,000 poisha)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/supplier-payments`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `spay-${Date.now()}` },
      body: {
        contactId: supplierId,
        amountMinor: 50000,
        paymentMethod: 'CASH',
        reference: 'VOUCH-001',
        description: 'Supplier cash payment',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.transaction.amount, 50000);

    // Remaining payable due = 300 BDT (30,000 poisha)
    const balRes = await apiRequest(`/businesses/${businessId}/khata/contacts/${supplierId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.data.balance.payableDue, 30000);
  });

  test('Step 11: Supplier Overpayment Guard (Attempt ৳400 when due is ৳300 -> Rejection)', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/supplier-payments`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `spay-over-${Date.now()}` },
      body: {
        contactId: supplierId,
        amountMinor: 40000,
        paymentMethod: 'CASH',
        description: 'Overpayment to supplier attempt',
      },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.code === 'OVERPAYMENT_REJECTED' || res.body.error.code === 'OVERPAYMENT_NOT_PERMITTED');
  });

  test('Step 12: Opening Balances on BOTH Contact (Receivable ৳300 & Payable ৳200)', async () => {
    // Record Receivable Opening Balance
    const resRec = await apiRequest(`/businesses/${businessId}/khata/opening-balances`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `op-rec-${Date.now()}` },
      body: {
        contactId: bothContactId,
        balanceType: 'RECEIVABLE',
        amountMinor: 30000,
        notes: 'Khata book legacy receivable',
      },
    });
    assert.equal(resRec.status, 201);

    // Record Payable Opening Balance
    const resPay = await apiRequest(`/businesses/${businessId}/khata/opening-balances`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `op-pay-${Date.now()}` },
      body: {
        contactId: bothContactId,
        balanceType: 'PAYABLE',
        amountMinor: 20000,
        notes: 'Khata book legacy payable',
      },
    });
    assert.equal(resPay.status, 201);

    // Verify non-netted balance API
    const balRes = await apiRequest(`/businesses/${businessId}/khata/contacts/${bothContactId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.data.balance.receivableDue, 30000);
    assert.equal(balRes.body.data.balance.payableDue, 20000);
  });

  test('Step 13: Digital Khata Dashboard Summary Verification', async () => {
    const res = await apiRequest(`/businesses/${businessId}/khata/summary`);
    assert.equal(res.status, 200);
    // Total Receivable: Rahim (400) + Haji Both (300) = ৳700.00 (70,000 poisha)
    assert.equal(res.body.data.totalReceivables, 70000);
    // Total Payable: Kalam (300) + Haji Both (200) = ৳500.00 (50,000 poisha)
    assert.equal(res.body.data.totalPayables, 50000);
    // Net: 700 - 500 = ৳200.00 (20,000 poisha)
    assert.equal(res.body.data.netBalance, 20000);
  });

  test('Step 14: Customer Statement with Chronological Running Balance', async () => {
    const res = await apiRequest(`/businesses/${businessId}/contacts/${customerId}/statement`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.statement.contact.displayName, 'Rahim Enterprise');
    assert.equal(res.body.data.statement.closingBalance, 40000);
    assert.ok(res.body.data.statement.entries.length >= 2);
  });

  test('Step 15: Transaction Reversal Audit Trail Preservation', async () => {
    // Record a temporary collection to reverse
    const collRes = await apiRequest(`/businesses/${businessId}/khata/collections`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `rev-target-${Date.now()}` },
      body: {
        contactId: customerId,
        amountMinor: 10000,
        paymentMethod: 'CASH',
        description: 'Payment to reverse',
      },
    });
    assert.equal(collRes.status, 201);
    const collTxId = collRes.body.data.transaction.id;

    // Reverse it
    const revRes = await apiRequest(`/businesses/${businessId}/khata/reversals`, {
      method: 'POST',
      headers: { 'x-idempotency-key': `rev-exec-${Date.now()}` },
      body: {
        transactionId: collTxId,
        reason: 'Customer cheque bounced / mistake entry',
      },
    });
    assert.equal(revRes.status, 200);

    // Balance restored to 400 BDT
    const balRes = await apiRequest(`/businesses/${businessId}/khata/contacts/${customerId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.data.balance.receivableDue, 40000);
  });

  test('Step 16: Multi-Tenant Tenant Switching & Isolation', async () => {
    // Register Business B
    const bizBRes = await apiRequest('/businesses', {
      method: 'POST',
      body: {
        name: 'Isolated Business B',
        businessType: 'SERVICE',
      },
    });
    assert.equal(bizBRes.status, 201);
    const bizBId = bizBRes.body.data.business.id;

    // Requesting Business A contacts under Business B header -> 404
    const crossRes = await apiRequest(`/businesses/${bizBId}/contacts/${customerId}`);
    assert.equal(crossRes.status, 404);

    // Business B summary is clean zero
    const bSummary = await apiRequest(`/businesses/${bizBId}/khata/summary`);
    assert.equal(bSummary.status, 200);
    assert.equal(bSummary.body.data.totalReceivables, 0);
    assert.equal(bSummary.body.data.totalPayables, 0);
  });
});
