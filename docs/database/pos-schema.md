# POS Engine Database Schema & Data Models

## 1. Overview
The POS Engine introduces three high-throughput, ACID-compliant MongoDB collections to manage physical checkout counters, cashier work shifts, and receipt checkout records.

---

## 2. Collections & Entity Schemas

### A. POS Terminals (`pos_terminals`)
Represents hardware counters or POS registers within a retail location.

```typescript
interface POSTerminalDocument extends Document {
  publicId: string;             // Prefix: 'trm_'
  businessPublicId: string;     // Multi-tenant business foreign key
  terminalName: string;         // e.g. "Counter 1", "Register West"
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  deviceInfo?: string;          // Browser / tablet device descriptor
  receiptHeader?: string;       // Custom shop header
  receiptFooter?: string;       // Custom Bengali footer ("ধন্যবাদ, আবার আসবেন")
  createdAt: Date;
  updatedAt: Date;
}
```

**Indexes:**
- `{ businessPublicId: 1, terminalName: 1 }` (Unique)
- `{ businessPublicId: 1, status: 1 }`

---

### B. POS Sessions (`pos_sessions`)
Represents a cashier's working shift at a terminal, recording opening cash, closed cash, and cumulative sales volume.

```typescript
interface POSSessionDocument extends Document {
  publicId: string;             // Prefix: 'pses_'
  businessPublicId: string;     // Multi-tenant business foreign key
  terminalPublicId?: string;    // Associated terminal ID
  cashierUserPublicId: string;  // User ID of operating cashier
  openedAt: Date;
  closedAt?: Date;
  status: 'OPEN' | 'CLOSED';
  openingCashMinor: number;     // Integer minor units (poisha)
  closingCashMinor?: number;    // Counted physical cash at shift close
  closingNote?: string;
  totalSalesVolumeMinor: number; // Cumulative total revenue
  salesCount: number;           // Total successful checkout transactions
  cashSalesVolumeMinor: number; // Volume paid in cash
  creditSalesVolumeMinor: number;// Volume issued on credit
  createdAt: Date;
  updatedAt: Date;
}
```

**Indexes:**
- `{ businessPublicId: 1, cashierUserPublicId: 1, status: 1 }`
- `{ businessPublicId: 1, openedAt: -1 }`

---

### C. POS Checkouts (`pos_checkouts`)
Represents an immutable retail checkout transaction record tying together invoice, receipt, line items, payment details, and session.

```typescript
interface POSCheckoutDocument extends Document {
  publicId: string;             // Prefix: 'pchk_'
  businessPublicId: string;     // Multi-tenant business foreign key
  invoicePublicId: string;      // Authoritative sales invoice ID
  sessionPublicId?: string;     // Active cashier session ID
  terminalPublicId?: string;    // Counter terminal ID
  receiptNumber: string;        // Formatted human-readable receipt (RCP-YYYYMMDD-XXXXX)
  customerPublicId?: string;    // Contact ID for credit/partial transactions
  cashierUserPublicId: string;  // Checkout operator
  checkoutType: 'CASH' | 'CREDIT' | 'PARTIAL' | 'BANK';
  subtotalMinor: number;        // Pre-discount total in poisha
  discountMinor: number;        // Total order and line discounts in poisha
  totalMinor: number;           // Grand total payable in poisha
  paidAmountMinor: number;      // Amount tendered and settled
  changeDueMinor: number;       // Cash change returned to customer
  remainingBalanceMinor: number;// Accounts receivable balance added to Khata
  itemsCount: number;           // Total line items sold
  items: Array<{
    productPublicId: string;
    productName: string;
    sku?: string;
    quantity: number;
    unitPriceMinor: number;
    lineDiscountMinor: number;
    totalMinor: number;
  }>;
  notes?: string;
  idempotencyKey?: string;      // Safe retry token
  payloadHash?: string;         // SHA-256 hash of checkout payload
  createdAt: Date;
  updatedAt: Date;
}
```

**Indexes:**
- `{ businessPublicId: 1, receiptNumber: 1 }` (Unique)
- `{ businessPublicId: 1, invoicePublicId: 1 }` (Unique)
- `{ businessPublicId: 1, idempotencyKey: 1 }` (Unique with `partialFilterExpression: { idempotencyKey: { $type: 'string' } }`)
- `{ businessPublicId: 1, createdAt: -1 }`
- `{ businessPublicId: 1, cashierUserPublicId: 1 }`

---

## 3. Data Integrity & Minor Currency Enforcement
- All monetary fields (`subtotalMinor`, `discountMinor`, `totalMinor`, `paidAmountMinor`, `changeDueMinor`, `remainingBalanceMinor`, `openingCashMinor`, `closingCashMinor`) are strictly validated non-negative safe integers.
- Quantities are strictly positive numbers.
- Timestamps are UTC ISO-8601 strings.
