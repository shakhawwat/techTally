# techyTally Purchases & Supplier Bill UI Architecture Guide

## Phase 02 / Step 04 Architecture Overview

techyTally's Purchases and Supplier Bill Management User Interface is designed and implemented Bengali-first with full English toggle support across **React Web** (`apps/web/src/features/purchases/`) and **Flutter Mobile** (`apps/mobile/lib/features/purchases/`).

All purchasing workflows integrate strictly with authoritative backend modules:
- Double-Entry General Ledger (Asset `1000`, Inventory Asset `1200`, Accounts Payable `2000`, Tax Receivable `1300`, Expense `6000`)
- Subledger Digital Khata (supplier payable balances and transaction history)
- Cashbox Cash Management (`CashVoucherModel` records for immediate supplier payments)
- Real-time stock receipts with Weighted Average Cost (WAC) valuation updates

---

### 1. General Ledger & Double-Entry Accounting Integration

When a purchase invoice or supplier bill transitions to `ISSUED`, the backend accounting engine generates verified balanced journal entries:

#### Credit Purchase (Payable) Journal Entry:
- **Debit**: Account `1200` (Inventory Asset) `[Net Subtotal Minor Units]`
- **Debit**: Account `1300` (Purchase Tax / Input VAT, if applicable) `[Tax Minor Units]`
- **Credit**: Account `2000` (Accounts Payable — Supplier Subledger) `[Total Bill Minor Units]`

#### Cash Purchase Journal Entry:
- **Debit**: Account `1200` (Inventory Asset) `[Net Subtotal Minor Units]`
- **Debit**: Account `1300` (Purchase Tax / Input VAT, if applicable) `[Tax Minor Units]`
- **Credit**: Account `1000` (Cash in Hand / Cashbox) `[Total Bill Minor Units]`

#### Weighted Average Cost (WAC) Recalculation:
Upon stock receipt, each line item updates the product's average acquisition cost:
$$\text{New WAC} = \frac{\text{Prior Valuation} + (\text{Received Qty} \times \text{Purchase Price})}{\text{Prior Qty} + \text{Received Qty}}$$

All amounts are strictly calculated in integer minor currency units (poisha). Zero floating-point math is allowed anywhere in the system.

---

### 2. UI Components & Layouts

#### 2.1 React Web (`apps/web/src/features/purchases/`)
- `components/PurchaseDashboard.tsx`:
  - 4 KPI summary cards (মোট ক্রয় - Total Purchases, নগদ ক্রয় - Cash Purchases, বাকি ক্রয় - Due Purchases, বকেয়া বিল - Unpaid Bills Count).
  - Search input for bill number and supplier name.
  - Filter tabs: সব (All), বকেয়া (Unpaid), পরিশোধিত (Paid), খসড়া (Draft).
  - Data table with invoice number, date, supplier name, total amount, paid amount, due amount, status badges, and action triggers.
- `components/PurchaseInvoiceBuilder.tsx`:
  - Supplier selection with quick-create trigger.
  - Purchase type toggle (`CREDIT` vs `CASH`).
  - Itemized line items builder:
    - Product picker with live stock level and purchase price preview.
    - Quantity input.
    - Unit purchase cost input (defaults to product last purchase cost).
    - Line item tax and discount controls.
  - `InvoiceTotalsPanel`: Live breakdown of Subtotal, Total Discount, Total Tax, Net Total, Paid Amount, and Balance Due.
  - Action buttons: "সংরক্ষণ করুন (Draft)" or "ইস্যু ও নিশ্চিত করুন (Issue & Post)".
- `components/PurchaseInvoiceDetailsModal.tsx`:
  - Complete supplier bill overview, contact details, itemized goods received.
  - Double-entry ledger audit trail preview.
  - Quick action to record payout if balance due > 0.
  - Print trigger opening formatted printable invoice layout.
- `components/RecordSupplierPaymentModal.tsx`:
  - Instant supplier payout modal with overpayment validation.
  - Payment method selector (`CASH`, `BANK`, `BKASH`, `NAGAD`).
  - Cashbox payout voucher generation on submission.

#### 2.2 Flutter Mobile (`apps/mobile/lib/features/purchases/`)
- `screens/purchase_overview_screen.dart`:
  - Pull-to-refresh overview screen with 4 KPI metric cards.
  - Filter chips for quick filtering (`সব`, `বকেয়া`, `পরিশোধিত`).
  - Search field by invoice number or supplier name.
  - `ListView` of purchase invoices with status badges and balance due highlights.
  - Floating Action Button linking directly to `CreatePurchaseInvoiceScreen`.
- `screens/create_purchase_invoice_screen.dart`:
  - Supplier dropdown with current payable balance indicator.
  - Payment type toggle (বাকি / নগদ).
  - Line items list with product picker, purchase unit cost, quantity counter, and line total.
  - Financial breakdown card (`InvoiceTotalsPanel`).
  - Multi-action bottom bar: "খসড়া সংরক্ষণ" and "ইস্যু করুন".
- `screens/purchase_invoice_details_screen.dart`:
  - Itemized table with unit cost, quantities, line totals, and payment status.
  - Action buttons: "বিল প্রিন্ট করুন" (Preview/Print dialog) and "টাকা পরিশোধ করুন" (Supplier Payout).
- `screens/record_supplier_payment_screen.dart`:
  - Payout amount input with max limit enforced to prevent overpayment.
  - Payment method dropdown and notes field.

---

### 3. API Integration Contract

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/purchases/summary` | Retrieves aggregate metrics: total purchases, cash purchases, due purchases, unpaid bill count |
| `GET` | `/purchases/invoices` | Paginated listing with filtering by `status`, `paymentStatus`, `supplierId`, `search` |
| `POST` | `/purchases/invoices` | Creates a new draft or direct purchase bill |
| `GET` | `/purchases/invoices/:id` | Fetches complete bill with line items and journal entries |
| `POST` | `/purchases/invoices/:id/issue` | Issues draft bill, posts GL journal, updates WAC and increases inventory stock |
| `POST` | `/purchases/invoices/:id/payments` | Records supplier payout, posts cash voucher, and updates payment status |
