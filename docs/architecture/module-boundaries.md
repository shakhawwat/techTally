# techyTally — Module Boundaries and Responsibilities

## 1. Modular Monolith Architecture

techyTally uses a modular monolith architecture within `services/api`. Each business domain is encapsulated in its own module with strict interface boundaries. Direct cross-module database mutations are forbidden; modules communicate through internal domain services or asynchronous worker events.

---

## 2. Domain Modules

### 2.1 Auth & Users (`modules/auth`)
- **Responsibility**: User registration, login, credential verification, password reset, token issuance (JWT), and session management.
- **Data Owned**: `users`, `refresh_tokens`.
- **Invariants**: Passwords must be hashed using strong one-way cryptographic algorithms (bcrypt/argon2). No plain credentials stored or logged.

### 2.2 Businesses & Memberships (`modules/businesses`)
- **Responsibility**: Business tenant creation, profile management, currency/locale configuration, and user-to-business role mapping (`OWNER`, `MANAGER`, `STAFF`).
- **Data Owned**: `businesses`, `business_memberships`.
- **Invariants**: A single user may belong to multiple businesses with different roles. Every business request must pass through tenant validation.

### 2.3 Contacts (`modules/contacts`)
- **Responsibility**: Customer and supplier directory management, credit limits, phone numbers, addresses, and balance rollups.
- **Data Owned**: `contacts`.
- **Invariants**: Contact balance is a calculated view derived from the accounting ledger (Khata journal entries); contacts never hold raw balances independent of ledger verification.

### 2.4 Accounting & Khata (`modules/accounting`, `modules/khata`)
- **Responsibility**: Chart of accounts, double-entry general ledger, customer/supplier khata (receivables/payables), debit and credit journal entries.
- **Data Owned**: `accounts`, `journal_entries`.
- **Invariants**: 
  - Every transaction must be balanced: $\sum \text{Debits} = \sum \text{Credits}$.
  - Journal entries are strictly append-only and immutable. Corrections must be booked as reversing journal entries.
  - All monetary values are integer minor currency units (e.g. Poisha).

### 2.5 Cashbox (`modules/cashbox`)
- **Responsibility**: Physical cash drawer tracking, daily opening and closing cash counts, manual cash ins/outs.
- **Architectural Mandate**: **Cashbox is NOT a second independent ledger.** The cashbox balance is the balance of the Business Cash Account (`accountType: 'ASSET'`, `subType: 'CASH'`) within the double-entry accounting ledger. Every cash in or cash out creates a valid journal entry.

### 2.6 Inventory (`modules/inventory`)
- **Responsibility**: Product catalog, stock tracking, unit conversions, low-stock alerts, and stock adjustments.
- **Data Owned**: `products`, `categories`, `stock_movements`.
- **Invariants**: Every physical stock change records an immutable `stock_movement` record tied to a purchase, sale, return, or explicit audit adjustment.

### 2.7 Sales, Invoices & Purchases (`modules/sales`, `modules/invoices`)
- **Responsibility**: Point of sale checkout, draft/finalized invoices, purchase orders, returns, and discounts.
- **Data Owned**: `invoices`, `invoice_items`, `purchases`.
- **Invariants**: Finalizing an invoice atomically posts balancing entries to the accounting ledger (Accounts Receivable, Sales Revenue, Tax Payable) and decrements inventory stock.

### 2.8 Payments & QR (`modules/payments`)
- **Responsibility**: Recording settlements (cash, bKash, Nagad, bank transfer), generating dynamic or static merchant QR codes, and payment intent tracking.
- **Data Owned**: `payment_intents`, `payment_records`.
- **Invariants**: A payment records a journal entry transferring from receivable/payable to cash/bank asset accounts.

### 2.9 Messaging & SMS (`modules/messaging`)
- **Responsibility**: Due payment reminders, invoice receipts, OTP verification, and promotional announcements.
- **Data Owned**: `messages`, `sms_logs`.
- **Invariants**: External SMS sending is dispatched asynchronously to the background worker with rate-limiting and audit tracking.

### 2.10 Subscriptions & Premium Plans (`modules/subscriptions`)
- **Responsibility**: Managing SaaS tiers (Free, Pro, Enterprise), recurring billing, module entitlement flags, and usage limits.
- **Data Owned**: `plans`, `subscriptions`.

### 2.11 SaaS Admin (`modules/admin`)
- **Responsibility**: Platform-level tenant listing, merchant status verification, system metrics, and administrative audit.
- **Invariants**: Admin operations are strictly isolated from normal merchant APIs with role-based guard `SUPER_ADMIN`.

---

## 3. Mobile Offline Sync Boundary

The Flutter mobile application interfaces with the API through a deterministic synchronization layer:
1. **Local Writes**: Operations are immediately applied to local SQLite storage with status `sync_status = 'pending'`.
2. **Sync Queue**: Mutations are enqueued with an incremental idempotency key and local sequence timestamp.
3. **Delta Sync Protocol**: When internet connectivity is restored, the mobile client sends pending queue items to `/api/v1/sync/push` and retrieves server updates via `/api/v1/sync/pull`.
4. **Conflict Resolution**: Server-wins strategy for operational metadata; ledger entries reject out-of-order duplicates using idempotency keys.
