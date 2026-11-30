# techyTally Sales & Invoicing UI Architecture Guide

## Phase 02 / Step 04 Architecture Overview

techyTally's Sales and Customer Invoicing User Interface is designed and implemented Bengali-first with full English toggle support across **React Web** (`apps/web/src/features/sales/`) and **Flutter Mobile** (`apps/mobile/lib/features/sales/`).

All sales workflows integrate strictly with authoritative backend modules:
- Double-Entry General Ledger (Asset `1000`, Receivable `1100`, Inventory Asset `1200`, Revenue `4000`, COGS `5000`)
- Subledger Digital Khata (customer attribution, outstanding balances)
- Cashbox Cash Management (`CashVoucherModel` records for immediate collections)
- Real-time stock movements & negative stock prevention guards

---

### 1. General Ledger & Double-Entry Accounting Integration

When a sales invoice transitions from `DRAFT` to `ISSUED`, the backend accounting engine generates verified balanced journal entries:

#### Credit Sale Journal Entry:
- **Debit**: Account `1100` (Accounts Receivable — Customer Subledger) `[Total Invoice Minor Units]`
- **Credit**: Account `4000` (Sales / Revenue) `[Net Subtotal Minor Units]`
- **Credit**: Account `2100` (Sales Tax / VAT Payable, if applicable) `[Tax Minor Units]`
- **Debit**: Account `5000` (Cost of Goods Sold — COGS) `[Weighted Average Cost × Quantity]`
- **Credit**: Account `1200` (Inventory Asset) `[Weighted Average Cost × Quantity]`

#### Cash Sale Journal Entry:
- **Debit**: Account `1000` (Cash in Hand / Cashbox) `[Total Invoice Minor Units]`
- **Credit**: Account `4000` (Sales / Revenue) `[Net Subtotal Minor Units]`
- **Credit**: Account `2100` (Sales Tax / VAT Payable) `[Tax Minor Units]`
- **Debit**: Account `5000` (Cost of Goods Sold) `[WAC × Quantity]`
- **Credit**: Account `1200` (Inventory Asset) `[WAC × Quantity]`

All amounts are strictly calculated in integer minor currency units (poisha). Zero floating-point math is allowed anywhere in the frontend or backend calculations.

---

### 2. UI Components & Layouts

#### 2.1 React Web (`apps/web/src/features/sales/`)
- `components/SalesDashboard.tsx`:
  - 4 KPI summary cards (মোট বিক্রয় - Total Sales, নগদ বিক্রয় - Cash Sales, বাকি বিক্রয় - Due Sales, বকেয়া চালান - Unpaid Count).
  - Search input for invoice number and customer name.
  - Filter tabs: সব (All), বকেয়া (Unpaid), পরিশোধিত (Paid), খসড়া (Draft).
  - Data table with invoice number, date, customer name, total amount, paid amount, due amount, status badges, and action triggers.
- `components/SalesInvoiceBuilder.tsx`:
  - Customer selection with quick-create trigger.
  - Invoice type toggle (`CREDIT` vs `CASH`).
  - Itemized line items builder:
    - Product picker with live stock level and selling price preview.
    - Quantity input with client-side and server-side negative stock validation.
    - Unit price input (defaults to product base price).
    - Line item tax and discount controls.
  - `InvoiceTotalsPanel`: Live breakdown of Subtotal, Total Discount, Total Tax, Net Total, Paid Amount, and Balance Due.
  - Action buttons: "সংরক্ষণ করুন (Draft)" or "ইস্যু ও নিশ্চিত করুন (Issue & Post)".
- `components/SalesInvoiceDetailsModal.tsx`:
  - Complete invoice overview, customer contact details, itemized breakdown.
  - Double-entry ledger audit trail preview.
  - Quick action to record collection if balance due > 0.
  - Print trigger opening formatted printable invoice layout.
- `components/RecordCustomerPaymentModal.tsx`:
  - Instant customer payment modal with overpayment validation.
  - Payment method selector (`CASH`, `BANK`, `BKASH`, `NAGAD`).
  - Cashbox voucher generation on submission.

#### 2.2 Flutter Mobile (`apps/mobile/lib/features/sales/`)
- `screens/sales_overview_screen.dart`:
  - Pull-to-refresh overview screen with 4 KPI metric cards.
  - Filter chips for quick filtering (`সব`, `বকেয়া`, `পরিশোধিত`).
  - Search field by invoice number or customer name.
  - `ListView` of sales invoices with status badges and balance due highlights.
  - Floating Action Button linking directly to `CreateSalesInvoiceScreen`.
- `screens/create_sales_invoice_screen.dart`:
  - Customer dropdown with customer balance indicator.
  - Payment type toggle (বাকি / নগদ).
  - Line items list with product picker, available stock indicators, quantity counter, and unit price field.
  - Financial breakdown card (`InvoiceTotalsPanel`).
  - Multi-action bottom bar: "খসড়া সংরক্ষণ" and "ইস্যু করুন".
- `screens/sales_invoice_details_screen.dart`:
  - Itemized table with unit price, quantities, line totals, and payment status.
  - Action buttons: "চালান প্রিন্ট করুন" (Preview/Print dialog) and "টাকা গ্রহণ করুন" (Collect Payment).
- `screens/record_customer_payment_screen.dart`:
  - Payment amount input with max limit enforced to prevent overpayment.
  - Payment method dropdown and notes field.

---

### 3. API Integration Contract

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/sales/summary` | Retrieves aggregate metrics: total sales, cash sales, due sales, unpaid count |
| `GET` | `/sales/invoices` | Paginated listing with filtering by `status`, `paymentStatus`, `customerId`, `search` |
| `POST` | `/sales/invoices` | Creates a new draft or direct sales invoice |
| `GET` | `/sales/invoices/:id` | Fetches complete invoice with line items and journal entries |
| `POST` | `/sales/invoices/:id/issue` | Issues draft invoice, posts GL journal, and deducts inventory stock |
| `POST` | `/sales/invoices/:id/payments` | Records customer collection, posts cash voucher, and updates payment status |
