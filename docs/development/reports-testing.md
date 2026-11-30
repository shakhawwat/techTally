# Financial Reporting Engine Test Suite Reference

**Product:** techyTally  
**Company:** Techy Fellow Limited  
**Module:** Financial Reporting Test Automation  

---

## 1. Test Suite Architecture

The test suite located at `services/api/src/modules/reports/__tests__/reports.test.ts` executes **25 comprehensive end-to-end integration tests** using Node.js native test runner (`node:test`) and real database transactions against the live MongoDB replica set (`mongodb://127.0.0.1:27019/techytally_dev?replicaSet=rs0`) and Redis client (`redis://127.0.0.1:6380`).

---

## 2. Test Execution Command

```bash
NODE_ENV=test npx tsx --test services/api/src/modules/reports/__tests__/reports.test.ts
```

**Results:**
- **25 / 25 Passing**
- **0 Failures**
- **0 Flaky tests**
- Execution Duration: ~1.8s

---

## 3. Test Categories & Scenarios Covered

### 3.1 Section 22 & 23 Acceptance Scenario (11 Tests)
1. **Establishes Opening Balances:** Opening Capital of ৳1,000 (Account 1000/3000) and Inventory of 100 kg Rice @ ৳50/kg = ৳5,000 (Account 1200/3900) prior to the active reporting period.
2. **Transaction A:** Credit sale of 10 kg Rice @ ৳80/kg = ৳800. Verifies Sales Revenue ৳800, COGS ৳500, stock deduction to 90 kg.
3. **Transaction B:** Customer collection of ৳300 cash. Verifies Customer receivable due reduces to ৳500.
4. **Transaction C:** Credit purchase of 20 kg Rice @ ৳60/kg = ৳1,200. Verifies supplier payable of ৳1,200 and stock increases to 110 kg.
5. **Transaction D:** Supplier payment of ৳400 cash. Verifies supplier payable reduces to ৳800 and cash decreases by ৳400.
6. **Profit & Loss Statement Verification:** Sales Revenue ৳800, COGS ৳500, Gross Profit ৳300, Expenses ৳0, Net Profit ৳300.
7. **Balance Sheet Equation Verification:** Assets (Cash ৳900 + AR ৳500 + Inventory ৳5,700 = ৳7,100) == Liabilities (AP ৳800) + Equity (Opening ৳6,000 + Current Earnings ৳300 = ৳6,300) = ৳7,100. Discrepancy = 0 poisha.
8. **Cash Movement Verification:** Opening Cash ৳1,000, Inflows ৳300, Outflows ৳400, Net Movement -৳100, Closing Cash ৳900.
9. **Subledgers Verification:** Customer Receivable ৳500 (Rahim Karim), Supplier Payable ৳800 (Bhai Bhai Agro), Inventory Quantity 110 kg, Inventory Value ৳5,700.
10. **Trial Balance Equality:** Total Debits (৳7,600) == Total Credits (৳7,600).
11. **Comprehensive Reconciliation:** Verifies all 7 audit checks report `BALANCED`.

### 3.2 Deep Dive Analytics (4 Tests)
1. **General Ledger Running Balances:** Prior opening balance computation and running balance verification.
2. **Sales Analytics:** Payment type segregation (Cash vs Credit) and catalog product breakdown without double-counting.
3. **Purchase Analytics:** Purchase bill breakdown by supplier and inventory vs expense.
4. **Owner Dashboard Metrics:** Verification of 12 executive KPIs in a single read-only call with zero mutations.

### 3.3 Edge Cases & Security (4 Tests)
1. **Empty Business:** Verifies that a newly created business with no transactions returns safe, zero-imbalance reports without throwing division-by-zero or undefined errors.
2. **Operating Expenses:** Verifies that administrative expenses reduce Net Profit without altering Gross Profit.
3. **Compensating Journal Reversal:** Verifies that posting a journal reversal cleanly offsets the original entry, returning net profit to prior state without ledger corruption.
4. **CSV Export & Formula Injection Prevention:** Verifies byte-order mark (\uFEFF / `0xEF 0xBB 0xBF`) for Bengali text and sanitization of malicious characters (`=`, `+`, `-`, `@`).

### 3.4 REST API & RBAC Security Verification (6 Tests)
1. **GET `/reports/dashboard`:** Verified HTTP 200 for Owner.
2. **GET `/reports/profit-loss?format=csv`:** Verified HTTP 200 and `text/csv; charset=utf-8` mime type with raw UTF-8 BOM bytes.
3. **Cross-Tenant Access Denial:** User from Business B accessing Business A reports receives HTTP 403 `TENANT_ACCESS_DENIED`.
4. **RBAC Guard for Cashier:** Cashier role attempting to access owner dashboard receives HTTP 403 `INSUFFICIENT_PERMISSIONS`.
5. **Unauthenticated Access:** Request with missing token receives HTTP 401.
6. **Live Audit Reconciliation Over HTTP:** Verifies HTTP 200 and `BALANCED` status payload.
