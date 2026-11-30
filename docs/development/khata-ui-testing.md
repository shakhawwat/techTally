# techyTally — Digital Khata UI & E2E Testing Guide

**Product**: techyTally  
**Owner**: Techy Fellow Limited  
**Milestone**: Phase 01 / Step 03 — World-Class Digital Khata Mobile & Web Implementation  

---

## 1. Overview of Test Suites

Testing for Phase 01 / Step 03 covers the full stack:
1. **Flutter Mobile Widget & Controller Tests**: Validates controller reactive state, minor unit currency formatting, and the complete Khata overview screen widget tree.
2. **React Web Component & Hook Tests**: Validates rendering of summary metrics, tabs, contact rows, modal popups, and user interactions.
3. **Backend Khata Engine & 16-Step E2E Verification**: Executes end-to-end multi-tenant workflows verifying credit sales, collections, purchases, payments, dual-role isolation, reversals, and dashboard aggregations against live MongoDB transactions.

---

## 2. Test Execution Commands

### 2.1 Flutter Mobile Tests
```bash
cd apps/mobile
flutter test
```
*Expected Result*: **17/17 tests pass** across `test/widget_test.dart` and `test/features/khata/khata_widget_test.dart`.

### 2.2 React Web Tests
```bash
npm --prefix apps/web test
```
*Expected Result*: **9/9 tests pass** across `src/test/app.test.tsx` and `src/features/khata/__tests__/KhataOverview.test.tsx`.

Web production bundle check:
```bash
npm --prefix apps/web run build
```
*Expected Result*: Vite builds cleanly with 0 TypeScript or lint errors.

### 2.3 Backend API Khata Tests
```bash
# Targeted 16-Step E2E Verification Suite
npx tsx --test services/api/src/modules/khata/__tests__/khata_e2e.test.ts

# Core Khata Service & Ledger Engine Test Suite
npx tsx --test services/api/src/modules/khata/__tests__/khata.test.ts

# Full API Test Suite (all 21 suites)
npm --prefix services/api run test
```
*Expected Result*: **107/107 tests pass** with zero failures.

### 2.4 Monorepo Typecheck
```bash
npm run typecheck
```
*Expected Result*: Passes across all workspaces with 0 errors.

---

## 3. The 16-Step End-to-End Verification Flow

The end-to-end integration test `services/api/src/modules/khata/__tests__/khata_e2e.test.ts` executes the following sequence:

1. **User Registration & Business Setup**: Creates verified owner account and initializes business profile with chart of accounts.
2. **Customer Creation**: Registers Rahim Store (`CUSTOMER`) with normalized BD phone number.
3. **Supplier Creation**: Registers Meghna Paper Mills (`SUPPLIER`).
4. **Dual-Role Partner Creation**: Registers Jamuna Traders (`BOTH`).
5. **Customer Opening Balance**: Posts ৳500 opening balance (DR 1100 AR, CR 3900 Opening Equity).
6. **Credit Sale (বাকিতে বিক্রি)**: Posts ৳1,500 credit sale to Rahim Store (DR 1100 AR, CR 4000 Sales Revenue).
7. **Customer Collection (বাকি আদায়)**: Collects ৳1,000 from Rahim Store (DR 1000 Cash, CR 1100 AR), reducing balance to ৳1,000 via FIFO allocation.
8. **Overpayment Defense**: Asserts that attempting to collect ৳1,500 (> remaining ৳1,000 due) is rejected with `OVERPAYMENT_REJECTED`.
9. **Credit Purchase (বাকিতে ক্রয়)**: Purchases ৳2,000 goods on credit from Meghna Paper (DR 6000 Expenses, CR 2000 AP).
10. **Supplier Payment (বাকি পরিশোধ)**: Pays ৳800 to Meghna Paper (DR 2000 AP, CR 1000 Cash), reducing payable to ৳1,200.
11. **Dual-Role Non-Netting Test**:
    - Posts ৳3,000 credit sale to Jamuna Traders (`receivableDue = 3000`).
    - Posts ৳1,000 credit purchase from Jamuna Traders (`payableDue = 1000`).
    - Verifies that `receivableDue` (৳3,000) and `payableDue` (৳1,000) remain strictly segregated and un-netted.
12. **Compensating Reversal**:
    - Reverses the ৳800 supplier payment.
    - Asserts that reversing journal is posted, original khata transaction status updates to `REVERSED`, and Meghna Paper payable is restored to ৳2,000.
13. **Customer Ledger Statement**: Fetches full statement for Rahim Store and verifies running balance progression.
14. **Authoritative Summary**: Calls `/api/v1/businesses/:id/khata/summary` and verifies that total receivables and total payables match GL balance sheets.
15. **Multi-Tenant Boundary Security**: Confirms that a separate tenant cannot read or post transactions against the primary business's contacts.
16. **Session & Auth Cleanup**: Closes session and database connections safely.
