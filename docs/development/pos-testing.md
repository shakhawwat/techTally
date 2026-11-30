# POS Engine Testing & Verification Report

## 1. Test Suite Summary
The backend POS test suite in `services/api/src/modules/pos/__tests__/pos.test.ts` executes **30 comprehensive tests** against live MongoDB replica set transactions and Redis session storage.

- **Suite Path**: `services/api/src/modules/pos/__tests__/pos.test.ts`
- **Total POS Tests**: 30
- **Total Backend Tests**: 210
- **Passing**: 210 / 210 (100% Green)
- **Execution Time**: ~6.4 seconds

---

## 2. Acceptance Scenario Verification (Section 21)

### Rice 100pk -> Sell 3 @ ৳80 = ৳240 (Cash ৳100, Credit ৳140)
- **Initial Setup**:
  - Initial Capital deposited: ৳2,000 (DR 1000 Cash on Hand: 200,000 poisha).
  - Opening stock created: 100 packets of rice @ ৳40 purchase cost = ৳4,000 valuation.
- **POS Checkout Action**:
  - Sell 3 packets of rice @ ৳80 selling price = ৳240 (24,000 poisha).
  - Cash tendered: ৳100 (10,000 poisha).
  - Credit amount remaining: ৳140 (14,000 poisha) assigned to customer.
- **Authoritative Verifications**:
  1. Cashbox balance: Exactly ৳2,000 + ৳100 = **৳2,100 (210,000 poisha)**.
  2. Accounts Receivable: Exactly **৳140 (14,000 poisha)** linked to Customer.
  3. Inventory stock: Exactly 100 - 3 = **97 packets** in stock.
  4. Inventory valuation: Exactly 97 * ৳40 = **৳3,880 (388,000 poisha)** matching General Ledger Account 1200.
  5. Cost of Goods Sold (COGS): Exactly 3 * ৳40 = **৳120 (12,000 poisha)** posted to Account 5000.
  6. Gross Profit: Sales Revenue (৳240) - COGS (৳120) = **৳120**.
  7. General Ledger Trial Balance: Completely balanced with **0 imbalance** (`totalDebit === totalCredit` and `isBalanced === true`).
  8. Idempotency replay: Replaying the checkout with the same `x-idempotency-key` returns identical receipt and checkout record without duplicate financial postings or double stock deduction.

---

## 3. Comprehensive Scenarios Matrix (Section 22)

| Scenario | Description | Status |
| :--- | :--- | :--- |
| **A** | Full cash checkout (walk-in customer without contact record) | **PASS** |
| **B** | Full credit checkout (valid customer, creates AR journal, 0 cash voucher) | **PASS** |
| **C** | Partially paid checkout (cash settlement + remaining balance in Khata) | **PASS** |
| **D** | Service-only product checkout (0 inventory movement, 0 COGS journal) | **PASS** |
| **E** | Fast product search by SKU | **PASS** |
| **F** | Fast product lookup by barcode | **PASS** |
| **G** | Out-of-stock rejection (prevents negative physical inventory) | **PASS** |
| **H** | Concurrent overselling prevention (atomic isolation aborts race condition) | **PASS** |
| **I** | Inactive product checkout rejection (`PRODUCT_INACTIVE`) | **PASS** |
| **J** | Cross-tenant product rejection (`PRODUCT_NOT_FOUND`) | **PASS** |
| **K** | Cross-tenant customer rejection (`CUSTOMER_NOT_FOUND`) | **PASS** |
| **L** | Price validation (rejects negative or floating point minor units) | **PASS** |
| **M** | Invalid quantity rejection (rejects 0 or negative quantities) | **PASS** |
| **N** | Line item discount validation (rejects discount exceeding line subtotal) | **PASS** |
| **O** | Smart cart calculation (calculates subtotal, discounts, change due non-mutating) | **PASS** |
| **P** | Idempotent request replay (identical response returned on retry) | **PASS** |
| **Q** | Idempotency conflict rejection (mismatched payload throws `IDEMPOTENCY_CONFLICT`) | **PASS** |
| **R** | Cashier vs Viewer RBAC (`CASHIER` permitted, `VIEWER` and Cross-tenant rejected with 403) | **PASS** |
| **S** | Session lifecycle (tracks sales volume, increments counts, closes shift cleanly) | **PASS** |
| **T** | Receipt retrieval by receipt number (immutable snapshot) | **PASS** |
| **U** | Daily POS report & shift summary generation | **PASS** |
| **V** | General ledger trial balance verification (0 imbalance) | **PASS** |
| **W** | Stock valuation reconciliation with General Ledger Account 1200 | **PASS** |
| **X** | Customer Khata subledger allocation verification | **PASS** |
| **Y** | Atomic transaction rollback (simulated failure leaves 0 orphaned records) | **PASS** |
| **Z** | Unauthenticated request rejection (HTTP 401) | **PASS** |
