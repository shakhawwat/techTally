# techyTally Invoices & Commercial Documents UI Architecture Guide

## Phase 02 / Step 04 Architecture Overview

Invoicing in techyTally is a unified commercial document layer underpinning both Customer Sales (`SalesInvoice`) and Supplier Purchases (`PurchaseInvoice`). 

This architecture guarantees mathematical precision, tenant data isolation, auditability, and consistent UI presentation across both **React Web** (`apps/web/src/features/invoices/`) and **Flutter Mobile** (`apps/mobile/lib/features/invoices/`).

---

### 1. Document Lifecycle & State Machine

Every commercial invoice transitions through deterministic states:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create Invoice / Bill
    DRAFT --> ISSUED: Issue & Post
    DRAFT --> VOID: Cancel Draft
    ISSUED --> VOID: Void (with compensating journal)
    
    state ISSUED {
        [*] --> UNPAID
        UNPAID --> PARTIALLY_PAID: Partial Collection/Payout
        PARTIALLY_PAID --> PAID: Full Payment Received
        UNPAID --> PAID: Full Payment Received
    }
```

- **`DRAFT`**: Document is editable. Does not affect general ledger, stock, or subledgers.
- **`ISSUED`**: Document is immutable. Journal entries are committed, inventory movements recorded, and subledger balances updated.
- **`VOID`**: Cancelled document. Reversing entries preserve historical audit integrity.

---

### 2. Currency & Minor Unit Precision

All monetary fields throughout invoices are represented as non-negative integers in minor units (**poisha** for BDT):
- $\text{৳ } 1.00 = 100 \text{ poisha}$
- Calculations:
  - $\text{Line Subtotal} = \text{Quantity} \times \text{Unit Price Minor}$
  - $\text{Total Discount} = \sum \text{Line Discounts Minor} + \text{Invoice Discount Minor}$
  - $\text{Total Tax} = \sum \text{Line Taxes Minor}$
  - $\text{Grand Total} = \text{Total Subtotal} - \text{Total Discount} + \text{Total Tax}$
  - $\text{Due Amount} = \max(0, \text{Grand Total} - \text{Paid Amount})$

---

### 3. Shared UI Components

#### 3.1 React Web (`apps/web/src/features/invoices/components/`)
1. **`InvoiceStatusBadge.tsx`**:
   - Status indicators with semantic color-coding:
     - `DRAFT`: Gray pill (`bg-slate-100 text-slate-700`) — খসড়া / Draft
     - `ISSUED`: Blue/Primary pill (`bg-sky-50 text-sky-700 border-sky-200`) — ইস্যু করা / Issued
     - `VOID`: Red pill (`bg-rose-50 text-rose-700`) — বাতিল / Void
2. **`PaymentStatusBadge.tsx`**:
   - Payment status indicators:
     - `PAID`: Green pill (`bg-emerald-50 text-emerald-700`) — পরিশোধিত / Paid
     - `PARTIALLY_PAID`: Amber pill (`bg-amber-50 text-amber-700`) — আংশিক পরিশোধ / Partial
     - `UNPAID`: Red pill (`bg-rose-50 text-rose-700`) — বকেয়া / Due
3. **`InvoiceTotalsPanel.tsx`**:
   - Standardized financial calculation display with minor unit formatting (`formatPoisha`).
   - Line-by-line summary: Subtotal, Discount, VAT/Tax, Grand Total, Amount Paid, and Balance Due.
4. **`InvoicePrintLayout.tsx`**:
   - Dual-mode print layout: Standard **A4 Commercial Invoice** and **80mm POS Thermal Receipt**.
   - Includes business letterhead, tax ID, customer/supplier details, itemized table, QR/barcode placeholder, and signature block.
   - Print media queries (`@media print`) ensure crisp printing with non-essential UI elements hidden.

#### 3.2 Flutter Mobile (`apps/mobile/lib/features/invoices/widgets/`)
1. **`invoice_status_badge.dart`**:
   - Localized status badges with border radius, themed colors, and Bengali labels.
2. **`payment_status_badge.dart`**:
   - High-contrast payment badges (`PAID`, `PARTIALLY_PAID`, `UNPAID`).
3. **`invoice_totals_panel.dart`**:
   - Polished card widget displaying the full financial summary.
4. **`printable_invoice_widget.dart`**:
   - Responsive dialog preview of commercial invoice for mobile users.
   - Provides instant "প্রিন্ট করুন" and "শেয়ার করুন" actions.

---

### 4. Tenant Isolation & Security

Every invoice query and mutation requires:
- `businessId` path/body validation strictly verified against the user's active tenant membership.
- RBAC validation (`MANAGE_SALES`, `MANAGE_PURCHASES`, or `OWNER`).
- Immutability guards preventing modifications to issued documents without explicit reversal actions.
