# techyTally — Database Schema: Accounts & Journal Entries

## 1. Accounts Collection (`accounts`)

Stores the tenant-specific Chart of Accounts.

### Document Schema
```typescript
{
  _id: ObjectId,
  publicId: String,               // "acc_<time>_<rand>"
  businessPublicId: String,       // "biz_<time>_<rand>"
  accountCode: String,            // "1000", "1100", etc.
  name: String,                   // "Cash on Hand", "Accounts Receivable"
  accountType: String,            // "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE"
  normalBalance: String,          // "DEBIT" | "CREDIT"
  parentAccountPublicId: String,  // Optional parent account publicId
  currency: String,               // "BDT"
  isActive: Boolean,              // true
  isSystemControlled: Boolean,    // true for default starter accounts
  description: String,
  schemaVersion: Number,          // 1
  createdAt: ISODate,
  updatedAt: ISODate
}
```

### Database Indexes
- `{ businessPublicId: 1, accountCode: 1 }` — **UNIQUE** (prevents duplicate account codes per tenant)
- `{ businessPublicId: 1, publicId: 1 }` — **UNIQUE** (fast tenant-scoped lookups)
- `{ businessPublicId: 1, accountType: 1, isActive: 1 }` — Compound index for filtered account browsing

---

## 2. Journal Entries Collection (`journal_entries`)

Stores atomic, immutable financial transactions with embedded line items.

### Document Schema
```typescript
{
  _id: ObjectId,
  publicId: String,                    // "jrn_<time>_<rand>"
  businessPublicId: String,            // "biz_<time>_<rand>"
  entryNumber: Number,                 // Sequential integer per tenant (1, 2, 3...)
  transactionDate: ISODate,            // Effective date of the transaction
  postingTimestamp: ISODate,           // System wall-clock posting time
  sourceType: String,                  // "SALE" | "EXPENSE" | "PAYMENT_RECEIVED" | "REVERSAL" | ...
  sourceReference: String,             // External/domain reference e.g. "INV-1001", "RCPT-501"
  description: String,                 // Human-readable narrative
  currency: String,                    // "BDT"
  totalDebit: Number,                  // Safe integer in minor units (poisha)
  totalCredit: Number,                 // Safe integer in minor units (poisha)
  lines: [
    {
      lineNumber: Number,              // 1, 2, 3...
      accountPublicId: String,         // "acc_..."
      accountCode: String,             // "1000"
      accountName: String,             // "Cash on Hand"
      debitAmount: Number,             // Non-negative integer poisha
      creditAmount: Number,            // Non-negative integer poisha
      contactPublicId: String,         // Optional customer/supplier identifier
      description: String
    }
  ],
  status: String,                      // "POSTED" | "REVERSED"
  reversalOfJournalPublicId: String,   // Set on compensating reversal entries
  reversedByJournalPublicId: String,   // Set on original entries when reversed
  reversalReason: String,
  idempotencyKey: String,              // Client-supplied idempotency token
  idempotencyPayloadHash: String,      // SHA-256 hash of posting parameters
  createdByUserPublicId: String,       // "usr_..."
  auditMetadata: {
    ipAddress: String,
    userAgent: String
  },
  schemaVersion: Number,               // 1
  createdAt: ISODate,
  updatedAt: ISODate
}
```

### Database Indexes
- `{ businessPublicId: 1, entryNumber: 1 }` — **UNIQUE** (ensures gapless sequential ordering per business)
- `{ businessPublicId: 1, publicId: 1 }` — **UNIQUE** (tenant-isolated primary key)
- `{ businessPublicId: 1, idempotencyKey: 1 }` — **UNIQUE (Partial Filter)** (idempotency safety)
- `{ businessPublicId: 1, sourceType: 1, sourceReference: 1 }` — **UNIQUE** (prevents duplicate source transactions)
- `{ businessPublicId: 1, reversalOfJournalPublicId: 1 }` — **UNIQUE (Partial Filter)** (prevents multiple reversals of the same original entry)
- `{ businessPublicId: 1, transactionDate: -1, entryNumber: -1 }` — Chronological ledger ordering
- `{ businessPublicId: 1, "lines.accountPublicId": 1, transactionDate: 1 }` — Fast account balance aggregation
