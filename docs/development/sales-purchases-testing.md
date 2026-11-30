# Sales, Purchases & Invoicing Testing Guide

## 1. Overview
The sales and purchases test suite (`services/api/src/modules/sales/__tests__/sales_purchases.test.ts`) verifies financial correctness, ledger balancing, multi-tenant security, and transactional integrity across sales, purchases, and invoices.

---

## 2. Running Test Suites

### Run All Backend Unit & Integration Tests (180 tests)
```bash
npm --prefix services/api run test
```

### Run Dedicated Sales & Purchases Test Suite (21 tests)
```bash
npm --prefix services/api run build
node --test services/api/dist/modules/sales/__tests__/sales_purchases.test.js
```

---

## 3. Financial Acceptance Verification: Section 21

The test suite executes the complete financial lifecycle specified in Section 21 of the requirements:

1. **Initial State**:
   - Owner deposits Cash Capital ৳1,000 (`DR 1000 Cash / CR 3000 Capital`).
   - Rice opening stock 100 kg @ ৳50/kg = ৳5,000 (`DR 1200 Inventory / CR 3900 Opening Equity`).
   - Verified balanced Trial Balance: Total Debits = Total Credits = ৳6,000.

2. **Step A — Credit Sale**:
   - 10 kg Rice sold @ ৳80/kg = ৳800 on credit to Customer Akash.
   - Revenue Journal: `DR 1100 AR ৳800 / CR 4000 Sales Revenue ৳800`.
   - COGS Journal: `DR 5000 COGS ৳500 / CR 1200 Inventory Asset ৳500`.
   - Stock remaining: 90 kg @ ৳50/kg = ৳4,500.
   - Khata statement: Customer owes ৳800.

3. **Step B — Customer Collection**:
   - Customer pays ৳300 cash.
   - Settlement Journal: `DR 1000 Cash ৳300 / CR 1100 AR ৳300`.
   - Cashbox: Cash voucher created (`KHATA_COLLECTION`).
   - Invoice Status: `PARTIALLY_PAID` (paidMinor: 30,000, outstandingMinor: 50,000).
   - Khata statement: Customer owes ৳500.

4. **Step C — Credit Purchase**:
   - 20 kg Rice purchased @ ৳60/kg = ৳1,200 on credit from Bengal Rice Mills.
   - Inventory Asset Journal: `DR 1200 Inventory Asset ৳1,200 / CR 2000 AP ৳1,200`.
   - Stock balance: 90 + 20 = 110 kg. Stock valuation: ৳4,500 + ৳1,200 = ৳5,700.
   - Khata statement: Business owes supplier ৳1,200.

5. **Step D — Supplier Payment**:
   - Business pays supplier ৳400 cash.
   - Settlement Journal: `DR 2000 AP ৳400 / CR 1000 Cash ৳400`.
   - Cashbox: Cash voucher created (`KHATA_PAYMENT`).
   - Invoice Status: `PARTIALLY_PAID` (paidMinor: 40,000, outstandingMinor: 80,000).
   - Khata statement: Business owes supplier ৳800.

6. **Step E — Final Reconciliation & Trial Balance**:
   - Cash on Hand (1000): ৳900 (90,000 poisha).
   - Accounts Receivable (1100): ৳500 (50,000 poisha).
   - Inventory Asset (1200): ৳5,700 (570,000 poisha).
   - Accounts Payable (2000): ৳800 (80,000 poisha).
   - Owner Capital (3000): ৳1,000 (100,000 poisha).
   - Opening Balance Equity (3900): ৳5,000 (500,000 poisha).
   - Sales Revenue (4000): ৳800 (80,000 poisha).
   - Cost of Goods Sold (5000): ৳500 (50,000 poisha).
   - **Total Debits**: 900 + 500 + 5,700 + 500 = **৳7,600** (760,000 poisha).
   - **Total Credits**: 800 + 1,000 + 5,000 + 800 = **৳7,600** (760,000 poisha).
   - **Imbalance**: **0 poisha** (`trialBalance.isBalanced === true`).
