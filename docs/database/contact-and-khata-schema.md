# TechyTally — Contact & Khata Database Schema

## 1. Overview

The Contact and Khata modules introduce three collections in MongoDB:
1. `contacts`: Stores business contacts (Customers, Suppliers, or Both) with phone normalization and credit limit tracking.
2. `khata_transactions`: Scoped transactional documents linked 1:1 with General Ledger journal entries.
3. `payment_allocations`: Tracks FIFO allocation links between payment transactions and outstanding credit sales/purchases.

---

## 2. Collections & Documents

### 2.1 `contacts` Collection

```typescript
interface IContactDocument {
  publicId: string; // 'cnt_...'
  businessPublicId: string; // 'biz_...'
  contactType: 'CUSTOMER' | 'SUPPLIER' | 'BOTH';
  displayName: string;
  phone?: string | null;
  phoneNormalized?: string | null; // e.g., '+8801712345678'
  address?: string | null;
  notes?: string | null;
  creditLimitMinor?: number | null; // Safe integer in poisha
  status: 'active' | 'archived';
  createdByUserPublicId: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Indexes:
- `{ businessPublicId: 1, publicId: 1 }` (unique)
- `{ businessPublicId: 1, contactType: 1, status: 1 }`
- `{ businessPublicId: 1, phoneNormalized: 1 }`
- `{ businessPublicId: 1, displayName: 1 }`

---

### 2.2 `khata_transactions` Collection

```typescript
interface IKhataTransactionDocument {
  publicId: string; // 'kht_...'
  businessPublicId: string; // 'biz_...'
  contactPublicId: string; // 'cnt_...'
  journalPublicId: string; // 'jrn_...'
  entryNumber: number; // General Ledger sequence number
  transactionDate: Date;
  transactionType:
    | 'CREDIT_SALE'
    | 'CUSTOMER_PAYMENT'
    | 'CREDIT_PURCHASE'
    | 'SUPPLIER_PAYMENT'
    | 'CUSTOMER_OPENING_BALANCE'
    | 'SUPPLIER_OPENING_BALANCE'
    | 'REVERSAL';
  description: string;
  amountMinor: number; // Face value in poisha
  moneyReceivedMinor: number; // Inflow poisha
  moneyPaidMinor: number; // Outflow poisha
  sourceReference: string;
  idempotencyKey?: string | null;
  status: 'POSTED' | 'REVERSED';
  reversalOfTransactionPublicId?: string | null;
  reversedByTransactionPublicId?: string | null;
  createdByUserPublicId: string;
  auditMetadata?: {
    ipAddress?: string;
    userAgent?: string;
  };
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Indexes:
- `{ businessPublicId: 1, publicId: 1 }` (unique)
- `{ businessPublicId: 1, contactPublicId: 1, transactionDate: 1, entryNumber: 1 }` (ledger statement index)
- `{ businessPublicId: 1, idempotencyKey: 1 }` (unique, partialFilterExpression: `{ idempotencyKey: { $type: 'string' } }`)
- `{ businessPublicId: 1, reversalOfTransactionPublicId: 1 }` (unique, partialFilterExpression)

---

### 2.3 `payment_allocations` Collection

```typescript
interface IPaymentAllocationDocument {
  publicId: string; // 'alc_...'
  businessPublicId: string;
  contactPublicId: string;
  paymentTransactionPublicId: string; // Khata payment transaction
  creditTransactionPublicId: string; // Credit sale or purchase transaction
  allocatedAmountMinor: number; // Poisha allocated
  createdAt: Date;
  updatedAt: Date;
}
```

#### Indexes:
- `{ businessPublicId: 1, publicId: 1 }` (unique)
- `{ businessPublicId: 1, paymentTransactionPublicId: 1 }`
- `{ businessPublicId: 1, creditTransactionPublicId: 1 }`
- `{ businessPublicId: 1, contactPublicId: 1 }`
