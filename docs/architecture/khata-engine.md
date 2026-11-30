# TechyTally — Digital Khata Engine Architecture

## 1. Overview & Purpose

The **Digital Khata Engine** in **techyTally** provides a modern, automated business ledger for small and medium enterprises in Bangladesh. Inspired by the daily operational simplicity of TallyKhata, techyTally combines intuitive business terminology (বাকি বিক্রি, বাকি আদায়, বাকি ক্রয়, বাকি পরিশোধ, প্রারম্ভিক বাকি) with a strict, immutable **Double-Entry General Ledger** backend.

Every transaction recorded in the Khata engine immediately posts a balanced accounting journal entry (`JournalEntryModel`) with attribution to the contact (`contactPublicId`), ensuring that sub-ledger balances and financial statement accounts (Accounts Receivable `1100`, Accounts Payable `2000`, Sales `4000`, Expenses `6000`, Opening Equity `3900`, Cash `1000`) always agree to the exact poisha (0.01 BDT).

---

## 2. Architectural Principles

### 2.1 Single Source of Financial Truth
There is no "shadow" ledger or disconnected balance tracker. All debtor and creditor balances are derived directly from the authoritative double-entry general ledger transactions tagged with `contactPublicId`.

### 2.2 Strict Integer Minor Currency Units (Poisha)
All monetary values are manipulated and persisted strictly as non-negative safe integers representing minor units (1 BDT = 100 poisha). Floating-point arithmetic is strictly prohibited throughout the codebase.

### 2.3 Non-Netting Rule for Dual-Role Contacts
A single contact marked as `BOTH` (acting simultaneously as a customer and a supplier) must **never** have their balances silently netted together.
- `receivableDue`: Outstanding balance owed by the contact for credit sales and customer opening balance.
- `payableDue`: Outstanding balance owed to the contact for credit purchases and supplier opening balance.
- `netDue`: Calculated as `receivableDue - payableDue` for high-level informational dashboards only, but individual balances are never cancelled out without an explicit legal netting journal entry.

### 2.4 Overpayment Prevention
Payments or collections exceeding the current outstanding due are rejected with `OVERPAYMENT_REJECTED` (`400 Bad Request`). This prevents negative dues or unintended customer credit balances unless an explicit deposit workflow is introduced.

### 2.5 FIFO Payment Allocation
When collections or supplier payments are posted, the engine automatically allocates the payment against outstanding credit transactions in strict chronological order (First-In, First-Out). Allocations are persisted in `payment_allocations`.

### 2.6 Full Auditability and Compensating Reversals
Financial transactions are never deleted or modified in place:
1. Reversal requests create a compensating journal entry with inverted debits and credits.
2. A compensating Khata transaction of type `REVERSAL` is inserted with `reversalOfTransactionPublicId`.
3. The original transaction is marked `status: 'REVERSED'` and references `reversedByTransactionPublicId`.
4. Payment allocations linked to the reversed transaction are safely unbound, restoring the open due of the original credit transaction.

---

## 3. Transaction Types and Journal Mappings

| Khata Transaction Type | Bengali UI Label | Debit Account | Credit Account | Contact Balance Impact |
|:---|:---|:---|:---|:---|
| `CREDIT_SALE` | বাকিতে বিক্রি | `1100` Accounts Receivable (with Contact) | `4000` Sales Revenue | Increases `receivableDue` |
| `CUSTOMER_PAYMENT` | টাকা পেলাম | `1000` Cash on Hand / `1010` Bank | `1100` Accounts Receivable (with Contact) | Decreases `receivableDue` |
| `CREDIT_PURCHASE` | বাকিতে কিনলাম | `6000` Operating Expenses | `2000` Accounts Payable (with Contact) | Increases `payableDue` |
| `SUPPLIER_PAYMENT` | টাকা দিলাম | `2000` Accounts Payable (with Contact) | `1000` Cash on Hand / `1010` Bank | Decreases `payableDue` |
| `CUSTOMER_OPENING_BALANCE` | কাস্টমার প্রারম্ভিক বাকি | `1100` Accounts Receivable (with Contact) | `3900` Opening Balance Equity | Increases `receivableDue` |
| `SUPPLIER_OPENING_BALANCE` | সাপ্লায়ার প্রারম্ভিক দেনা | `3900` Opening Balance Equity | `2000` Accounts Payable (with Contact) | Increases `payableDue` |
| `REVERSAL` | বাতিল / রিভার্সাল | Inverted original debit account | Inverted original credit account | Restores previous balance |

---

## 4. Multi-Tenant Isolation & Security

1. **Tenant Identification**: Every database query and write operation includes `businessPublicId` indexed with tenant sharding keys.
2. **Access Control**:
   - `contacts:read`: View contacts, balances, and statements.
   - `contacts:manage`: Create, update, or archive contacts.
   - `khata:read`: View Khata transactions and summaries.
   - `khata:post`: Post credit sales, collections, purchases, and payments.
   - `khata:reverse`: Reverse erroneous entries (requires Owner or Manager role).
3. **Cross-Tenant Guard**: Any attempt to post a transaction referencing a contact from another business is rejected immediately with `404 Not Found`.
