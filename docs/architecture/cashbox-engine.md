# Cashbox & Daily Cash Management Engine Architecture

## 1. Overview & System Purpose
The **Cashbox Engine** in `techyTally` provides an authoritative, double-entry integrated cash management subsystem for daily business operations. It models the physical cash drawer (ক্যাশ বাক্স), tracks daily cash inflows and outflows, enforces single-open-session concurrency guards, and performs daily cash reconciliation against the authoritative General Ledger without inventing unbacked balancing entries.

## 2. Core Accounting Invariants
1. **Single Source of Truth**:
   - The Cashbox is not an isolated ledger. The single authoritative source of cash truth is the General Ledger account code `1000` (`Cash on Hand`), which operates with normal `DEBIT` balance semantics.
2. **Double-Entry Journal Postings**:
   - **Cash Income (ক্যাশ বিক্রি / অন্যান্য আয়)**:
     $$\text{DR } 1000 \text{ (Cash on Hand)}, \quad \text{CR } 4000 \text{ (Sales Revenue)}$$
   - **Cash Expense (নগদ খরচ / পেটি ক্যাশ)**:
     $$\text{DR } 6000 \text{ (Operating Expenses)}, \quad \text{CR } 1000 \text{ (Cash on Hand)}$$
   - **Owner Deposit (মূলধন জমা)**:
     $$\text{DR } 1000 \text{ (Cash on Hand)}, \quad \text{CR } 3000 \text{ (Owner Capital)}$$
   - **Owner Withdrawal (ব্যক্তিগত উত্তোলন)**:
     $$\text{DR } 3100 \text{ (Owner Drawings)}, \quad \text{CR } 1000 \text{ (Cash on Hand)}$$
   - **Bank-to-Cash Transfer (ব্যাংক থেকে উত্তোলন)**:
     $$\text{DR } 1000 \text{ (Cash on Hand)}, \quad \text{CR } 1010 \text{ (Bank)}$$
   - **Cash-to-Bank Transfer (ব্যাংকে জমা)**:
     $$\text{DR } 1010 \text{ (Bank)}, \quad \text{CR } 1000 \text{ (Cash on Hand)}$$
3. **Seamless Digital Khata Interoperability**:
   - Customer collection (`DR 1000 Cash, CR 1100 AR`) and supplier payment (`DR 2000 AP, CR 1000 Cash`) post to Account `1000`. The Cashbox transaction history queries Account `1000` journal entries directly, eliminating duplicate entries or out-of-sync balances.
4. **No Phantom Balancing Entries**:
   - During session closing reconciliation, physical counts are compared to the General Ledger expected cash. If a discrepancy exists (shortage or surplus), the variance is explicitly recorded on the session document and flagged as `RECONCILIATION_REQUIRED`. No automatic journal entries are created to forge zero-variance.
5. **Idempotency & Immutability**:
   - All financial vouchers support `idempotencyKey`. Reversals generate compensating double-entry journals with full audit logging; vouchers and journals are never deleted.

## 3. Concurrency & Session Management
- A MongoDB unique partial index `{ businessPublicId: 1, status: 1 }` where `status: 'OPEN'` guarantees that at most one drawer session can be active per business at any instant.
- Any attempt to open a second concurrent drawer session fails immediately with a `409 Conflict` (`ACTIVE_SESSION_EXISTS`).

## 4. Timezone Precision
- Daily boundaries for summary totals (today's inflow, outflow, and net flow) are computed in `Asia/Dhaka` (UTC+6) using exact millisecond arithmetic:
  $$\text{UTC Start} = \text{Dhaka Midnight} - 6 \text{ hours}$$
