# Cashbox UI Automated Test Results

## 1. Web React Vitest Suite
Location: `apps/web/src/features/cashbox/__tests__/CashboxDashboard.test.tsx`
Command: `npm --prefix apps/web test`

### Test Cases Verified:
1. `renders Cashbox dashboard with Bengali headers and 4 summary cards` — Verifies Bengali headers, current cash balance, today's inflow, today's outflow, and net change.
2. `renders quick action buttons and active drawer shift banner` — Verifies all 6 action buttons and active session status.
3. `renders transactions table with inflow, outflow, and running balances` — Verifies table columns, running balances, and direction badges.
4. `submits Cash In modal correctly` — Verifies amount conversion to integer poisha and submission to `/api/v1/businesses/:id/cashbox/income`.
5. `submits Cash Out modal with expense category correctly` — Verifies category selection and submission to `/api/v1/businesses/:id/cashbox/expenses`.
6. `displays expected ledger cash and variance in CashSessionModal` — Verifies real-time calculation of shortage (e.g., `-৳10.00`) against expected General Ledger cash.

**Result: 6/6 tests passing (Total Web Suite: 38/38 passing).**

---

## 2. Mobile Flutter Test Suite
Location: `apps/mobile/test/features/cashbox/cashbox_widget_test.dart`
Command: `cd apps/mobile && flutter test`

### Test Cases Verified:
1. `CashSummaryCard renders formatted balance and labels` — Verifies Bengali labels and formatting.
2. `CashTransactionTile renders inflow and outflow items correctly` — Verifies direction icon, description, amount, and running balance.
3. `CashTransactionTile shows reversal strike-through when reversed` — Verifies immutable reversal visual indication.

**Result: 3/3 tests passing (Total Mobile Suite: 23/23 passing).**

---

## 3. Real End-to-End Acceptance Test (Section 17)
Location: `services/api/src/modules/cashbox/__tests__/cashbox_e2e.test.ts`
Command: `node --env-file=.env --test services/api/dist/modules/cashbox/__tests__/cashbox_e2e.test.js`

### 13-Step Verification:
1. Register test user.
2. Create test business.
3. Initialize valid accounts (`1000`, `1010`, `4000`, `6000`, `3000`, `3100`).
4. Post owner cash deposit of ৳1,000.
5. Post customer cash collection of ৳600 against established receivable.
6. Post cash expense of ৳200.
7. Verify expected cash balance ৳1,400.
8. Open cash drawer session with ৳1,000.
9. Count physical cash ৳1,390 and close session.
10. Verify shortage exactly -৳10 (-1,000 poisha) with status `RECONCILIATION_REQUIRED`.
11. Verify General Ledger Account `1000` balance matches Cashbox summary (৳1,400).
12. Verify no duplicate postings (3 transactions total).
13. Verify business isolation between Business A and Business B (0 transactions, 0 balance for Business B).

**Result: PASS (100% agreement, zero phantom adjustment journals created).**
