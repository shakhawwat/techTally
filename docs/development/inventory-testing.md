# techyTally Inventory Testing & Financial Verification Guide

**Milestone:** Phase 02 / Step 01  
**Scope:** Automated testing, financial reconciliation, and edge-case validation for the Inventory Backend.

---

## 1. Test Architecture

The inventory test suite is located at:
`services/api/src/modules/inventory/__tests__/inventory.test.ts`

It executes using Node.js 20's native test runner (`node:test`) against the live MongoDB 7.0 replica set (`rs0`) and Redis 7.2 instance, spinning up an ephemeral HTTP server to test complete end-to-end REST interactions.

### Execution Command
```bash
node --test services/api/dist/modules/inventory/__tests__/inventory.test.js
```

---

## 2. Test Suites & Coverage Breakdown

### Suite 1: Canonical Provisioning & Unit Conversion Engine
- Canonical accounts verified: Inventory Asset (`1200`), Opening Balance Equity (`3900`), Operating Expenses (`6000`), Cost of Goods Sold (`5000`).
- Category provisioning: Default categories (Grocery, Electronics, etc.) provisioned idempotently.
- Unit conversions: Tested exact metric conversions (KG <-> GRAM, LITER <-> ML) with 3 decimal precision.
- Unit safety guards: Incompatible unit families (KG to LITER, KG to PIECE) throw `INCOMPATIBLE_UNITS`.
- Package units: BOX/PACKET conversions blocked without configured package multipliers.

### Suite 2: Product Catalog Management
- Product creation: English and Bengali names (`Miniket Rice` / `মিনিকেট চাল`).
- SKU uniqueness: Duplicate SKUs within the same business are strictly rejected.
- Multi-tenant SKU scoping: Identical SKUs allowed in separate business tenants.
- Search & filters: Full-text substring search by name, Bengali name, and SKU.
- Updating & archiving: Modifying selling prices and safe archiving without deleting historical data.

### Suite 3: Section 18 Financial Acceptance Scenario
- **Product:** Rice (Unit: Kilogram, SKU: `RICE-ACCEPTANCE`)
- **Opening Stock:** 100 kg @ ৳50.00/kg = ৳5,000.00 (500,000 poisha).
  - General Ledger: Debit Account `1200` (৳5,000.00), Credit Account `3900` (৳5,000.00).
  - Linked movement created with `journalPublicId`.
- **Stock Adjustment Out:** 10 kg damaged.
  - Proportional WAC valuation: 10 kg @ ৳50.00 = ৳500.00 (50,000 poisha).
  - General Ledger: Debit Account `6000` (৳500.00), Credit Account `1200` (৳500.00).
- **Post-Adjustment Verification:**
  - Remaining stock: 90 kg.
  - Remaining valuation: ৳4,500.00 (450,000 poisha).
  - General Ledger Account `1200` balance: ৳4,500.00.
  - `isReconciled`: `true` (GL balance matches stock valuation exactly).
  - Trial balance: `isBalanced: true`, total debits equal total credits.
  - Recalculated movements match projection 100%.

### Suite 4: Edge Cases, Guards & Compensating Reversals
- **Duplicate Opening:** Blocked without idempotency key; idempotent retry returns existing movement without double-counting.
- **Negative Stock Prevention:** Attempting to deduct 95 kg when stock on hand is 90 kg throws `INSUFFICIENT_STOCK`.
- **Invalid Quantities:** Quantities $\le 0$ or exceeding 3 decimal places rejected.
- **Multi-Tenant Isolation:** Business B cannot access or mutate Business A products or movements.
- **RBAC:** Cashier permitted to read catalog, but blocked from adjustments (`403 Forbidden`) and valuation breakdowns.
- **Compensating Reversal:** Reversing the 10 kg adjustment reverses the accounting journal and restores stock back to 100 kg and ৳5,000 valuation.
- **History Preservation:** Deletion of a product with historical stock movements is blocked with `Cannot delete product with historical stock movement(s)`.

---

## 3. Regression Results

| Test Target | Runner | Passed / Total | Status |
| :--- | :--- | :--- | :--- |
| **Inventory Backend Engine** | `node:test` | **28 / 28** | Passed |
| **Services/API Full Suite** | `tsx --test` | **159 / 159** | Passed |
| **Cashbox Domain Suite** | `node:test` | **23 / 23** | Passed |
| **Web Vitest Suite** | `vitest run` | **38 / 38** | Passed |
| **Mobile Flutter Suite** | `flutter test` | **23 / 23** | Passed |
| **Mobile Static Analysis** | `flutter analyze` | **0 issues** | Clean |
| **Monorepo Typecheck** | `npm run typecheck` | **5 workspaces** | Clean (0 errors) |
