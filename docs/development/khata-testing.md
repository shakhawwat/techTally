# TechyTally — Khata Testing & Verification Guide

## 1. Overview

The Digital Khata Engine test suite lives in:
`services/api/src/modules/khata/__tests__/khata.test.ts`

It verifies:
1. **Bangladeshi Phone Normalization & Bengali Numeral conversion** (`০১৭১...` -> `+880171...`).
2. **Contact Lifecycle (CRUD)**: Create, list, retrieve, update, archive.
3. **Scenario A (Credit Sale)**: ৳1,000 credit sale creates DR AR 1100, CR Sales 4000, Cash 1000 untouched.
4. **Scenario B (Customer Collection)**: ৳600 collection creates DR Cash 1000, CR AR 1100, updates contact due to ৳400, and performs FIFO allocation.
5. **Overpayment Rejection**: Attempting to collect > outstanding due is rejected with `OVERPAYMENT_REJECTED`.
6. **Scenario C (Credit Purchase)**: ৳800 credit purchase creates DR Purchases 5000/6000, CR AP 2000.
7. **Scenario D (Supplier Payment)**: ৳500 payment creates DR AP 2000, CR Cash 1000, remaining payable ৳300.
8. **Scenario E & F (Opening Balances)**: Customer opening balance (DR 1100, CR 3900) & Supplier opening balance (DR 3900, CR 2000).
9. **Dual-Role Isolation**: Contact with type `BOTH` maintains independent `receivableDue` and `payableDue` without cross-netting.
10. **Compensating Reversals**: Reversal creates offsetting journal, marks original `REVERSED`, restores due, and unbinds allocations.
11. **Multi-Tenant Security**: Business B cannot read or post transactions against Business A contacts or Khata.
12. **Authoritative Dashboard Summary**: Correct business-wide aggregate figures.

---

## 2. Running Automated Tests

### Run Khata Tests Only
```bash
npx tsx --test services/api/src/modules/khata/__tests__/khata.test.ts
```

### Run Entire API Test Suite
```bash
npm --prefix services/api run test
```

### Run Monorepo Typecheck
```bash
npm run typecheck
```

### Run Mobile Tests
```bash
cd apps/mobile && flutter test
```
