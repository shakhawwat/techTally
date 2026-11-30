# Cashbox Test Suite & Verification Results

## 1. Overview
The Cashbox test suite is located at:
`services/api/src/modules/cashbox/__tests__/cashbox.test.ts`

It verifies the complete end-to-end lifecycle of the Cashbox & Daily Cash Management subsystem, including the strict financial acceptance scenario specified in Section 12.

## 2. Test Execution
```bash
node --env-file=.env --test services/api/dist/modules/cashbox/__tests__/cashbox.test.js
```

## 3. Test Suites & Results
- **Canonical Accounts & Categories Provisioning**:
  - Resolves canonical accounts `1000` (Cash on Hand), `1010` (Bank), `4000` (Revenue), `6000` (Expense), `3000` (Capital), `3100` (Drawings).
  - Idempotently provisions 8 default expense categories.
- **Cash Drawer Session Lifecycle & Concurrency**:
  - Session opening with physical count.
  - Concurrency guard preventing multiple open sessions per drawer (HTTP 409 `ACTIVE_SESSION_EXISTS`).
  - Session closing with physical reconciliation notes and status `RECONCILIATION_REQUIRED`.
  - Rejection of attempts to close an already closed session (HTTP 400 `SESSION_ALREADY_CLOSED`).
- **Financial Acceptance Scenario (Section 12)**:
  - Starting cash injection: ৳1,000 (100,000 poisha).
  - Opening Cashbox session with ৳1,000.
  - Khata customer collection: ৳600 (60,000 poisha) (DR 1000, CR 1100).
  - Petty cash expense: ৳200 (20,000 poisha) (DR 6000, CR 1000).
  - Expected ending cash: ৳1,400 (140,000 poisha).
  - Declared physical count: ৳1,390 (139,000 poisha).
  - Discrepancy computed: -৳10 (-1,000 poisha).
  - Status marked `RECONCILIATION_REQUIRED`.
  - No phantom balancing journal entries created.
  - Khata collection reflected exactly once in Cashbox.
  - General Ledger and Trial Balance remain completely balanced.
- **Direct Cash Operations & Bank Transfers**:
  - Direct cash counter income.
  - Owner drawings.
  - Bank-to-Cash and Cash-to-Bank inter-account transfers.
- **Transaction Reversals & Immutability**:
  - Compensating reversal journal creation.
  - Marking voucher `isReversed: true` with audit reason.
  - Rejection of double reversal (HTTP 400 `ALREADY_REVERSED`).
- **RBAC & Multi-Tenant Isolation**:
  - Cashier permitted to read summary and post expenses, forbidden from reversing.
  - Viewer forbidden from posting transactions.
  - Complete data isolation between tenants (0 transaction leakage across businesses).

**Status: 23/23 tests passing.**
