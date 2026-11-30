# POS & Smart Cashier UI Architecture & Integration Guide

## 1. Overview
The **techyTally Point of Sale (POS) & Smart Cashier UI** is designed for high-frequency retail and wholesale checkout environments. It delivers a Bengali-first, ultra-responsive experience across both **React Web** (`apps/web`) and **Flutter Mobile** (`apps/mobile`), while strictly enforcing financial and inventory integrity through the authoritative backend engine.

### Core Guarantees:
- **Zero Floating-Point Arithmetic**: All prices, discounts, and payments use exact integer poisha (1 BDT = 100 poisha).
- **Authoritative Ledger & Stock**: Checkout communicates directly with `/api/v1/businesses/:businessId/pos/checkout`. No local ledger or client-side bookkeeping is fabricated.
- **Hardware & Keyboard Integration**: Fast barcode scanner listener with debounce and automatic cart addition.
- **Atomic Idempotency**: Unique `x-idempotency-key` generated per checkout attempt to prevent duplicate debiting on network retries or double-clicks.
- **Printable Receipts**: Native 80mm thermal receipt and standard A4 invoice layouts using clean `@media print` styling.

---

## 2. Web UI Component Architecture (`apps/web`)

### Component Directory: `apps/web/src/features/pos/`
1. **`PosDashboard.tsx`**: Top-level orchestrator. Coordinates active shift session, tab switching (`checkout`, `history`, `reports`), notifications, and modals.
2. **`ProductCatalog.tsx`**: Fast product browser with keyword search, stock status filtering (`ALL`, `IN_STOCK`, `LOW_STOCK`), and out-of-stock disable guards.
3. **`BarcodeSearch.tsx`**: Hardware barcode scanner event listener. Buffers sequential keystrokes (<50ms inter-stroke interval) and dispatches auto-add requests on `Enter`.
4. **`CartPanel.tsx`**: Interactive line items list, item quantity steppers, per-line discount inputs, order-level discount, Khata customer picker, calculation totals breakdown, and checkout trigger.
5. **`PaymentModal.tsx`**: Multi-method checkout modal:
   - **Cash Sale**: Tendered cash input and automated change due display. Walk-in permitted.
   - **Credit Sale (বাকি বিক্রি)**: Customer selection mandatory. Automatically posts to Accounts Receivable and Khata ledger.
   - **Partial Sale (নগদ জমা + বাকি)**: Split payment with cash deposit and remaining due balance.
   - **Bank Sale**: Internal bookkeeping note for General Ledger Account 1010.
   - Guarded by client-side validation, submit debouncing, and `x-idempotency-key`.
6. **`CheckoutSuccessModal.tsx`**: Post-checkout feedback displaying receipt number, invoice number, change due, receipt preview button, and instant new sale reset.
7. **`ReceiptModal.tsx`**: Print-ready receipt modal with 80mm thermal receipt and full A4 invoice switch, Bengali headers, customer meta, itemized breakdown, and signature areas.
8. **`PosSessionModal.tsx`**: Cashier shift session management (open shift with opening cash float, close shift with counted drawer cash and variance calculation).
9. **`PosHistoryView.tsx`**: Transaction history browser with date range filters, checkout type filters, pagination, and one-click receipt viewing.
10. **`PosReportsView.tsx`**: Daily closing report with date selector, 6 KPI cards, top-selling products table, and cashier performance breakdown.

---

## 3. Flutter Mobile Component Architecture (`apps/mobile`)

### Component Directory: `apps/mobile/lib/features/pos/`
1. **`controllers/pos_controller.dart`**: Unified state manager extending `ChangeNotifier`. Manages product catalog, in-memory cart, non-mutating preview calculations, shift sessions, daily reports, and transaction history.
2. **`screens/pos_overview_screen.dart`**: Mobile POS home featuring daily KPI summary chips, barcode/SKU search input, product catalog grid, and sticky bottom cart floating bar.
3. **`screens/pos_cart_screen.dart`**: Full-screen cart manager with quantity steppers, discount input, customer modal picker (integrating `KhataController`), and checkout proceed button.
4. **`screens/pos_payment_screen.dart`**: Touch-optimized payment selector for Cash, Credit, Partial, and Bank methods with realtime change calculation.
5. **`screens/pos_checkout_success_screen.dart`**: Mobile completion banner with receipt summary, change due, and digital receipt navigation.
6. **`screens/pos_receipt_screen.dart`**: Formatted digital sales receipt with thermal formatting, company details, line items table, and financial balances.
7. **`screens/pos_sales_history_screen.dart`**: Transaction history list with pull-to-refresh and receipt modal drill-down.
8. **`screens/pos_session_screen.dart`**: Mobile shift session management (Open Float / Close Shift).
9. **`screens/pos_reports_screen.dart`**: Daily POS report with date picker, KPI summary grid, top selling items, and cashier sales list.
10. **`widgets/pos_product_card.dart`**: Reusable product card with stock badges, Bengali price formatting, and add action.
11. **`widgets/pos_cart_item_tile.dart`**: Reusable cart line item with quantity increment/decrement controls.

---

## 4. Financial Calculations & State Flow

```
[ Barcode Scanner / Catalog Tap ]
               │
               ▼
[ Add to In-Memory Cart ]
               │
               ▼
[ Debounced /checkout/preview Call ] ──▶ Returns Subtotal, Discounts, Tax, Change Due
               │
               ▼
[ Select Payment Method & Tendered Cash ]
               │
               ▼
[ POST /pos/checkout with Idempotency Key ]
               │
      ┌────────┴────────────────────┐
      ▼                             ▼
[ MongoDB ACID Transaction ]   [ Receipt & Invoice Generated ]
  - Stock Deducted (FIFO/WAC)    - Printable 80mm / A4 Layout
  - Cashbox Journal (1000/1010)  - Success Modal Displayed
  - AR Journal (1100 Khata)      - Shift Stats Updated
  - COGS & Sales Posted
```

---

## 5. Idempotency Key Contract
Every checkout payload sent to `/api/v1/businesses/:businessId/pos/checkout` must include a unique HTTP header:
```http
x-idempotency-key: pos-chk-<timestamp>-<random-hex>
```
If the network connection drops or the cashier double-clicks:
1. The server detects the existing idempotency record in MongoDB / Redis.
2. The server returns the previously committed checkout result without executing a second stock deduction or double accounting journal.
3. The client receives the identical receipt and confirms the sale safely.
