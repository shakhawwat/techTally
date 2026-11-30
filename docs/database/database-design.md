# techyTally — Database Architecture & Schema Design

## 1. Overview & Conventions

techyTally employs **MongoDB** as its primary operational multi-tenant database and **SQLite** as the local offline storage engine on mobile clients.

### 1.1 Database Naming Conventions
- **Production Database**: `techytally_prod`
- **Development Database**: `techytally_dev`
- **Test Database**: `techytally_test`
- **Collection Names**: Plural, lowercase snake_case (e.g. `users`, `businesses`, `journal_entries`).
- **Field Names**: camelCase (e.g. `businessId`, `createdAt`, `minorAmount`).
- **Identifiers**: 24-character hexadecimal ObjectId representations or UUIDv4 strings.

### 1.2 Mandatory Architectural Rules
1. **Multi-Tenant Scoping**: Every business-owned collection MUST include an indexed `businessId` field. Queries across business collections without `businessId` in the predicate are strictly prohibited.
2. **Financial Precision**: All monetary values are represented as 64-bit integer minor currency units (`minorAmount`). For Bangladeshi Taka (BDT), 1 BDT = 100 Poisha. A transaction of ৳ 250.50 is stored as `25050`. Floating-point currency storage is strictly banned.
3. **Unified Single Ledger**: The Cashbox does **not** maintain a separate or disconnected financial ledger. Cashbox movements are recorded as journal entries against the business's Cash Asset Account.
4. **Step 01 Isolation**: No connection to MongoDB is established during Step 01.

---

## 2. Collection Schemas

### 2.1 `users`
Global platform user identities.
```typescript
interface User {
  _id: ObjectId;
  email: string;             // Unique, lowercased
  phone: string;             // Unique, E.164 formatted (+880...)
  passwordHash: string;      // Bcrypt/Argon2
  fullName: string;
  preferredLanguage: 'bn' | 'en';
  isPlatformAdmin: boolean;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.2 `businesses`
Tenant entities representing shops, merchant stores, or companies.
```typescript
interface Business {
  _id: ObjectId;
  name: string;
  legalName?: string;
  businessType: 'RETAIL' | 'WHOLESALE' | 'SERVICE' | 'OTHER';
  currency: 'BDT' | 'USD';
  phone: string;
  address?: {
    street: string;
    city: string;
    division: string;
    postalCode: string;
  };
  isActive: boolean;
  subscriptionPlanId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.3 `business_memberships`
Role-based tenant access bindings.
```typescript
interface BusinessMembership {
  _id: ObjectId;
  businessId: ObjectId;     // Indexed
  userId: ObjectId;         // Indexed
  role: 'OWNER' | 'MANAGER' | 'STAFF';
  permissions: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
// Unique compound index: { businessId: 1, userId: 1 }
```

### 2.4 `contacts`
Customer and supplier entities.
```typescript
interface Contact {
  _id: ObjectId;
  businessId: ObjectId;     // Indexed
  type: 'CUSTOMER' | 'SUPPLIER' | 'BOTH';
  name: string;
  phone: string;            // Indexed
  email?: string;
  address?: string;
  creditLimitMinor: number; // Integer minor currency units (0 = unlimited)
  notes?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
// Compound index: { businessId: 1, phone: 1 }
```

### 2.5 `accounts` (Chart of Accounts)
Chart of accounts for each business tenant.
```typescript
interface Account {
  _id: ObjectId;
  businessId: ObjectId;     // Indexed
  code: string;             // e.g., '1010-CASH', '1020-BANK', '1200-AR', '2010-AP'
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  subType?: 'CASH' | 'BANK' | 'RECEIVABLE' | 'PAYABLE' | 'INVENTORY' | 'SALES' | 'COST_OF_GOODS';
  currency: 'BDT' | 'USD';
  isSystem: boolean;        // Cannot be deleted if true
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.6 `journal_entries` (Double-Entry General Ledger)
Immutable append-only financial journal.
```typescript
interface JournalEntryLine {
  accountId: ObjectId;
  contactId?: ObjectId;     // Populated if related to customer/supplier khata
  direction: 'DEBIT' | 'CREDIT';
  amountMinor: number;      // Integer minor currency units (always > 0)
  description?: string;
}

interface JournalEntry {
  _id: ObjectId;
  businessId: ObjectId;     // Indexed
  entryNumber: string;      // e.g. JE-2026-0001
  transactionDate: Date;    // Indexed
  referenceType: 'INVOICE' | 'PAYMENT' | 'CASHBOX' | 'MANUAL_KHATA' | 'EXPENSE';
  referenceId?: ObjectId;
  description: string;
  lines: JournalEntryLine[]; // Must balance: sum(DEBIT) == sum(CREDIT)
  createdById: ObjectId;
  idempotencyKey?: string;  // Indexed for deduplicating offline mobile syncs
  createdAt: Date;
}
// Invariant check: lines.filter(l => l.direction === 'DEBIT').reduce((acc, l) => acc + l.amountMinor, 0)
//               === lines.filter(l => l.direction === 'CREDIT').reduce((acc, l) => acc + l.amountMinor, 0)
```

### 2.7 `cashbox_sessions` (Physical Cash Drawer Control)
Manages cash drawer verification sessions and reconciles to the Cash Asset Account.
```typescript
interface CashboxSession {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  openedById: ObjectId;
  closedById?: ObjectId;
  openedAt: Date;
  closedAt?: Date;
  openingCashMinor: number;     // Physical count at start
  expectedCashMinor?: number;   // Calculated from opening + net cash journal entries
  actualCashMinor?: number;     // Physical count at close
  differenceMinor?: number;     // actual - expected
  status: 'OPEN' | 'CLOSED';
  notes?: string;
}
```

### 2.8 `products` & `inventory`
Catalog items and stock movements.
```typescript
interface Product {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  sku?: string;
  name: string;
  nameBn?: string;
  categoryId?: ObjectId;
  purchasePriceMinor: number;   // In minor currency units
  sellingPriceMinor: number;    // In minor currency units
  currentStock: number;
  unit: string;                 // 'piece', 'kg', 'liter', 'box'
  minStockAlert: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StockMovement {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  productId: ObjectId;          // Indexed
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  referenceType: 'SALE' | 'PURCHASE' | 'RETURN' | 'AUDIT';
  referenceId?: ObjectId;
  createdById: ObjectId;
  createdAt: Date;
}
```

### 2.9 `invoices` & `purchases`
Sales transactions and purchase bills.
```typescript
interface InvoiceItem {
  productId: ObjectId;
  productName: string;
  unitPriceMinor: number;
  quantity: number;
  totalMinor: number;
}

interface Invoice {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  invoiceNumber: string;        // e.g. INV-2026-0001
  customerId?: ObjectId;        // Null for walk-in retail
  items: InvoiceItem[];
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidAmountMinor: number;
  dueAmountMinor: number;
  status: 'PAID' | 'PARTIAL' | 'UNPAID' | 'CANCELLED';
  journalEntryId?: ObjectId;    // Linked double-entry ledger entry
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.10 `payment_intents` & `payment_records`
Digital payments, QR code flows, and cash settlements.
```typescript
interface PaymentIntent {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  referenceType: 'INVOICE' | 'SUBSCRIPTION' | 'KHATA_DUE';
  referenceId: ObjectId;
  amountMinor: number;
  currency: 'BDT';
  gateway: 'BKASH' | 'NAGAD' | 'CASH' | 'BANK';
  gatewayTransactionId?: string;
  qrPayload?: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.11 `plans` & `subscriptions`
SaaS monetization and tier management.
```typescript
interface Plan {
  _id: ObjectId;
  code: 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';
  name: string;
  monthlyFeeMinor: number;
  features: string[];
  maxUsers: number;
  maxMonthlyInvoices: number;
  isActive: boolean;
}

interface Subscription {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  planId: ObjectId;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.12 `messages` & `sms_logs`
Customer notifications and reminders.
```typescript
interface SmsLog {
  _id: ObjectId;
  businessId: ObjectId;         // Indexed
  recipientPhone: string;
  recipientContactId?: ObjectId;
  messageType: 'DUE_REMINDER' | 'INVOICE_RECEIPT' | 'OTP' | 'PROMOTION';
  content: string;
  smsCount: number;             // Standard 160-char GSM or 70-char Unicode
  provider: string;
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';
  gatewayResponseId?: string;
  createdAt: Date;
}
```

### 2.13 `audit_logs`
Tenant security and compliance log.
```typescript
interface AuditLog {
  _id: ObjectId;
  businessId?: ObjectId;        // Indexed (empty for global platform operations)
  userId: ObjectId;             // Actor
  action: string;               // e.g., 'INVOICE_CREATED', 'JOURNAL_REVERSED'
  resourceType: string;
  resourceId: string;
  ipAddress?: string;
  userAgent?: string;
  changes?: {
    before: unknown;
    after: unknown;
  };
  timestamp: Date;              // TTL or indexed
}
```
