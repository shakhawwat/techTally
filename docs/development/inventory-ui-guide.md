# techyTally Inventory & Stock Accounting UI Guide

## Phase 02 / Step 02 Architecture Overview

techyTally's Inventory & Stock Accounting User Interface is built Bengali-first with full English toggle support across **React Web** (`apps/web/src/features/inventory/`) and **Flutter Mobile** (`apps/mobile/lib/features/inventory/`).

### 1. General Ledger Reconciliation & Authoritative Model
- **Account 1200 (`Inventory Asset`) Integration**:
  The user interface directly visualizes the real-time reconciliation state between General Ledger Account `1200` and the aggregated valuation across all active `StockItem` and `Product` records.
- **Reconciliation Ribbon**:
  - **Reconciled (`isReconciled: true`)**: Emerald badge displaying `✅ জেনারেল লেজার ও স্টক মূল্যায়ন সম্পূর্ণ সমন্বিত (Reconciled)` with live GL balance comparison.
  - **Variance Alert (`isReconciled: false`)**: Crimson alert highlighting discrepancy between physical item valuations and ledger balance.

### 2. Weighted Average Cost (WAC) Valuation
- Minor integer unit calculations: Zero floating-point arithmetic. All prices, stock costs, and inventory values are maintained in minor poisha units.
- Real-time adjustment preview: When recording a `STOCK_ADJUSTMENT_OUT` or `STOCK_ADJUSTMENT_IN`, the modal dynamically computes the estimated GL deduction or addition based on the current WAC average unit cost:
  $$\text{Unit Cost} = \frac{\text{Current Stock Valuation Minor}}{\text{Current Stock Quantity}}$$

### 3. Quick Action Capabilities
1. **নতুন পণ্য যোগ (Add Product)**:
   - Name (English & Bengali), SKU code, Barcode, Category dropdown, Unit of measurement (`PIECE`, `KG`, `LITER`, `BOX`, `PACKET`, etc.), Purchase price, Selling price, Low stock threshold, Track inventory toggle.
2. **প্রারম্ভিক স্টক (Opening Stock)**:
   - Historical stock onboarding with acquisition unit cost preview and GL impact preview (DR 1200 Inventory Asset / CR 3900 Opening Balance Equity).
3. **স্টক সমন্বয় (Stock Adjustment)**:
   - Controlled adjustments (`STOCK_ADJUSTMENT_IN` / `STOCK_ADJUSTMENT_OUT`) with reason taxonomy (`DAMAGED`, `EXPIRED`, `COUNT_DISCREPANCY`, `INTERNAL_USE`, `OTHER`).
   - Hard negative stock prevention guard blocking attempts to deduct more units than currently on hand.
4. **নতুন ক্যাটাগরি (Add Category)**:
   - Product category hierarchy management.
5. **বারকোড স্ক্যান (Barcode Lookup)**:
   - Instant search supporting physical USB keyboard-wedge barcode scanners and manual SKU entry.
6. **স্টক মুভমেন্ট হিস্ট্রি (Movement Ledger & Reversal)**:
   - Audit trail of all stock receipts, issues, adjustments, and opening stock entries with compensating reversal trigger requiring audit reasons.

### 4. Component Structure

#### Web (`apps/web/src/features/inventory/`)
- `types/inventory.types.ts`: Re-exported contracts from `@techytally/contracts`.
- `services/inventoryService.ts`: REST client wrapper with automatic idempotency key generation.
- `hooks/useInventory.ts`: React hook managing summary, products, categories, movements, loading, error, and mutation helpers with business isolation refs.
- `components/InventorySummaryCard.tsx`: 4 styled KPI cards (products, valuation, low_stock, out_of_stock).
- `components/InventoryActionButtons.tsx`: 6 action triggers.
- `components/ProductModal.tsx`: Complete create/edit form.
- `components/OpeningStockModal.tsx`: Opening stock form with live valuation preview and GL impact indicator.
- `components/StockAdjustmentModal.tsx`: Controlled adjustments with live WAC valuation calculation.
- `components/CategoryModal.tsx`: Category creation modal.
- `components/BarcodeLookupModal.tsx`: Fast search supporting USB barcode scanners and manual text input.
- `components/StockMovementsModal.tsx`: Movement history table with status badges and compensating reversal button.
- `components/ProductTable.tsx`: Master product catalog table with search, category filter, status filter, warning badges, action icons, and pagination.
- `components/InventoryDashboard.tsx`: Container view with header, reconciliation banner, KPI grid, toolbar, and product table.

#### Mobile (`apps/mobile/lib/features/inventory/`)
- `models/inventory_models.dart`: Models for `Product`, `ProductCategory`, `StockMovement`, `InventorySummary`.
- `controllers/inventory_controller.dart`: Reactive controller managing state and API calls.
- `widgets/inventory_summary_card.dart`: 4 styled KPI cards and GL reconciliation ribbon.
- `widgets/product_list_tile.dart`: Product tile with stock level pills, pricing, and action triggers.
- `widgets/stock_movement_tile.dart`: Movement ledger item tile.
- `widgets/inventory_action_forms.dart`: Bottom-sheet forms for Add/Edit Product, Opening Stock, Stock Adjustment.
- `screens/inventory_overview_screen.dart`: Main screen with pull-to-refresh, summary cards, action buttons, search, filter chips, and product list.
