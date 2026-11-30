# techyTally — Core Double-Entry Accounting Architecture

## 1. Overview & Architectural Principles

The **techyTally** accounting core is an ACID-compliant, immutable double-entry bookkeeping engine designed specifically for small and medium enterprise multi-tenant SaaS.

### Core Principles
1. **Immutable Historical Ledgers**: Posted journals are permanently immutable. No updates or hard deletions are permitted. Corrections are accomplished solely via balanced compensating reversal journals.
2. **Integer Minor Currency Units**: All financial calculations are executed using exact safe integer minor units (poisha for BDT, where ৳1.00 = 100 poisha). Floating-point representations are strictly prohibited.
3. **Embedded Transactional Invariants**: Journal lines are embedded atomically inside their parent `JournalEntry` document within MongoDB replica set transactions (`rs0`).
4. **Idempotency & Deduplication**: All posting commands support client/source idempotency keys backed by compound unique database indexes and SHA-256 payload integrity hashing.
5. **Zero Trust Client Isolation**: Balances, ledger entries, and accounts are exclusively verified and computed server-side under validated tenant constraints (`businessPublicId`).

---

## 2. Fundamental Accounting Invariants

Every financial entry processed by the engine must satisfy the following 12 invariants:

1. **Equilibrium**: Total debits strictly equal total credits ($\sum \text{Debits} = \sum \text{Credits}$).
2. **Completeness**: A minimum of two distinct journal lines must exist per entry.
3. **Non-Negativity**: All debit and credit line amounts must be non-negative integer poisha ($\ge 0$).
4. **Single-Sided Lines**: A single journal line cannot contain both a debit and a credit amount.
5. **Tenant Purity**: Every line within a journal must belong to the exact same business tenant.
6. **Account Ownership**: All referenced accounts must exist, be active, and belong strictly to the target business tenant.
7. **Currency Consistency**: All lines must transact in the business's designated currency (BDT).
8. **Immutability**: Posted journal documents cannot be edited, reordered, or deleted.
9. **Idempotent Protection**: Resubmitting the same idempotency key with identical payload returns the established journal without duplicate postings. Tampered payloads under the same key are rejected with `IDEMPOTENCY_CONFLICT`.
10. **Atomicity**: The transaction either commits completely or aborts completely.
11. **Compensating Reversals**: Reversals invert debits and credits, reference the original journal, and prevent duplicate reversals.
12. **Server-Side Balance Derivation**: Account balances are computed directly from the immutable journal lines or verifiable read projections.

---

## 3. Account Types & Normal Balance Sides

| Account Type | Standard Code Range | Normal Balance Side | Calculation Formula |
|---|---|---|---|
| **ASSET** | 1000 – 1999 | **DEBIT** | $\text{Balance} = \sum \text{Debits} - \sum \text{Credits}$ |
| **LIABILITY** | 2000 – 2999 | **CREDIT** | $\text{Balance} = \sum \text{Credits} - \sum \text{Debits}$ |
| **EQUITY** | 3000 – 3999 | **CREDIT** | $\text{Balance} = \sum \text{Credits} - \sum \text{Debits}$ |
| **INCOME** | 4000 – 4999 | **CREDIT** | $\text{Balance} = \sum \text{Credits} - \sum \text{Debits}$ |
| **EXPENSE** | 5000 – 6999 | **DEBIT** | $\text{Balance} = \sum \text{Debits} - \sum \text{Credits}$ |

*Note: Contra accounts (such as Owner Drawings `3100` under Equity and Sales Returns `4100` under Income) have their normal balance side set to **DEBIT**.*

---

## 4. Multi-Document Transaction Posting Flow

```
[ Domain Operation / Internal Command ]
                  │
                  ▼
   Validate Lines & Balance (Debits == Credits)
                  │
                  ▼
       Start MongoDB Session
                  │
                  ▼
        withTransaction()
         ├── 1. Check Idempotency Key & Payload Hash
         ├── 2. Check Source Reference Uniqueness
         ├── 3. Validate Account Ownership & Status
         ├── 4. Generate Atomic Sequential Entry Number
         ├── 5. Persist Immutable JournalEntry Document
         └── 6. Commit ACID Transaction
                  │
                  ▼
         Record Audit Event (Out-of-band)
                  │
                  ▼
      Return Confirmed Public Journal
```
