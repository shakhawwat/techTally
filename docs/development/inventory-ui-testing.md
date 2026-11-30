# techyTally Inventory & Stock Accounting UI Testing Guide

## Test Suites & Verification Execution

### 1. Web Vitest Suite (`apps/web`)
Execute all React Web tests including `InventoryDashboard` unit tests:
```bash
npm --prefix apps/web test -- --run
```
Expected Result:
- **8 test files passed** (8/8)
- **43 tests passed** (43/43)
- Covers summary metrics, GL reconciliation ribbon, 6 quick action triggers, product modals, opening stock, and stock adjustment dialogs.

### 2. Web Production Build (`apps/web`)
Verify TypeScript type safety and production asset compilation:
```bash
npm --prefix apps/web run build
```
Expected Result:
- Zero TypeScript diagnostics.
- Production bundle successfully generated in `dist/`.

### 3. Mobile Flutter Test Suite (`apps/mobile`)
Execute Flutter widget tests:
```bash
cd apps/mobile && flutter test
```
Expected Result:
- **26 tests passed** (26/26) across cashbox, dashboard, khata, authentication, and inventory widget suites.
- Covers `InventorySummaryCard`, `ProductListTile`, `StockMovementTile`, and `BusinessToolsGrid` navigation callback.

### 4. Mobile Static Analysis (`apps/mobile`)
Verify Dart syntax and lint compliance:
```bash
cd apps/mobile && flutter analyze
```
Expected Result:
- `No issues found! (ran in ~3.1s)`

### 5. Backend Prerequisite Verification (`services/api`)
Run the backend inventory and double-entry integration suite:
```bash
node --test services/api/dist/modules/inventory/__tests__/inventory.test.js
npm --prefix services/api run test
```
Expected Result:
- **159 / 159 tests passing** across 34 suites with zero failures.

### 6. Monorepo Typecheck
Verify cross-workspace contracts and type declarations:
```bash
npm run typecheck
```
Expected Result:
- Passes cleanly across all 5 workspace projects (`web`, `api`, `worker`, `config`, `contracts`).
