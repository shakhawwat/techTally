# Enterprise-Grade POS & Retail Checkout Engine Architecture

## 1. Overview & Purpose
The Point of Sale (POS) Engine in `services/api/src/modules/pos/` provides high-speed, enterprise-grade retail checkout and counter operations for Bangladesh SME merchants, grocery stores, pharmacies, and wholesale retail counters.

### Core Principles
1. **Single Authoritative Source of Truth**: POS checkouts directly orchestrate `SalesService` within the same atomic MongoDB transaction (`ClientSession`). No separate or competing sales ledgers exist.
2. **Double-Entry Financial Integrity**: Every checkout immediately triggers authoritative General Ledger journal entries with zero floating point representation (100% integer minor poisha units):
   - Cash checkout: DR 1000 Cash on Hand, CR 4000 Sales Revenue.
   - Credit checkout: DR 1100 Accounts Receivable, CR 4000 Sales Revenue (linked to Customer contact).
   - Partially paid checkout: DR 1000 Cash on Hand, DR 1100 Accounts Receivable, CR 4000 Sales Revenue.
   - Cost of Goods Sold (COGS): DR 5000 Cost of Goods Sold, CR 1200 Inventory Asset (based on real-time Weighted Average Cost).
3. **Automatic Subledger Synchrony**:
   - **Cashbox Integration**: Cash portions automatically generate cash voucher records (`CashVoucherModel`), updating current day cash balances instantly.
   - **Digital Khata Integration**: Unpaid credit portions immediately attribute to the customer's Khata subledger without duplicate ledger records.
   - **Inventory Integration**: Immediate physical stock deduction (`StockMovementType.SALE_OUT`), preventing race-condition overselling.
4. **Resilient Terminal & Shift Session Lifecycle**:
   - Support for multiple physical counter terminals per business tenant.
   - Open/close cashier shift sessions with live tracking of sales count, cash collected, credit issued, and closing notes.
5. **Fast Product Search & Smart Cart Preview**:
   - Fast lookup by SKU, Barcode, English name, and Bengali name (`nameBn`).
   - Non-mutating cart calculation with item-level and order-level discount computation, tax, and change due.
6. **Strict Idempotency & Concurrency Safety**:
   - Replay protection via `idempotencyKey` with payload hash validation (`IDEMPOTENCY_CONFLICT` on mismatched payloads).
   - Multi-document MongoDB ACID transaction guarantees all-or-nothing atomicity.

---

## 2. Retail POS Checkout Flow

```mermaid
sequenceDiagram
    autonumber
    participant Client as POS Client / Cashier
    participant POSCtrl as POSController
    participant POSSvc as POSService
    participant SalesSvc as SalesService
    participant InvSvc as InventoryService
    participant AcctSvc as AccountingService
    participant CashboxSvc as CashboxService
    participant DB as MongoDB Replica Set

    Client->>POSCtrl: POST /pos/checkout (items, paymentType, amounts)
    POSCtrl->>POSSvc: checkout(businessPublicId, input, userId)
    POSSvc->>DB: Begin ACID Transaction (ClientSession)
    
    alt Idempotency Replay
        POSSvc->>DB: Check pos_checkouts by (businessPublicId, idempotencyKey)
        Note over POSSvc: If found with matching hash, return existing record
    end

    POSSvc->>InvSvc: Verify active status & available stock for all physical items
    POSSvc->>SalesSvc: createSalesInvoice (issueImmediately=true, parentSession)
    
    Note over SalesSvc,AcctSvc: Posts Revenue Journal (DR Cash/AR, CR 4000 Sales)<br/>Posts COGS Journal (DR 5000 COGS, CR 1200 Inventory)<br/>Deducts stock via StockMovementModel
    
    alt Partially Paid Sale
        POSSvc->>SalesSvc: recordPayment(cashAmount, parentSession)
        Note over SalesSvc,CashboxSvc: Posts Cash Receipt Journal<br/>Creates CashVoucherModel
    end

    POSSvc->>DB: Create POSCheckoutModel (receiptNumber, totals)
    POSSvc->>DB: Update POSSessionModel (increment salesCount, volumes)
    POSSvc->>DB: Commit ACID Transaction
    POSSvc-->>POSCtrl: Return POSCheckoutPublic with receipt
    POSCtrl-->>Client: HTTP 201 Created (Receipt & Invoice Data)
```

---

## 3. Financial Journal Matrix

| Checkout Type | Customer Required | Revenue Journal | COGS Journal | Cashbox Voucher | Khata Attribution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CASH** | Optional (Walk-in supported) | DR 1000 Cash on Hand<br/>CR 4000 Sales Revenue | DR 5000 COGS<br/>CR 1200 Inventory Asset | Created (`CashVoucherModel`) | None |
| **CREDIT** | **Yes** (Customer mandatory) | DR 1100 Accounts Receivable<br/>CR 4000 Sales Revenue | DR 5000 COGS<br/>CR 1200 Inventory Asset | None | Yes (receivable attributed to Customer) |
| **PARTIAL** | **Yes** (Customer mandatory) | DR 1100 Accounts Receivable<br/>CR 4000 Sales Revenue<br/>*(Followed by payment settlement)*<br/>DR 1000 Cash on Hand<br/>CR 1100 Accounts Receivable | DR 5000 COGS<br/>CR 1200 Inventory Asset | Created for cash portion | Yes (remaining balance attributed to Customer) |

---

## 4. Multi-Tenant Security & RBAC Guards

All POS endpoints are mounted under `/api/v1/businesses/:businessId/pos` and guarded by authentication and role-based permissions:

| Permission | Minimum Role | Allowed Operations |
| :--- | :--- | :--- |
| `POS_READ` | `VIEWER`, `CASHIER`, `ACCOUNTANT`, `MANAGER`, `OWNER` | Product search, receipt retrieval, terminal viewing |
| `POS_CHECKOUT` | `CASHIER`, `MANAGER`, `OWNER` | Process retail sales checkout, calculate smart cart |
| `POS_SESSIONS` | `CASHIER`, `MANAGER`, `OWNER` | Open shift, close shift, view active cashier session |
| `POS_MANAGE` | `MANAGER`, `OWNER` | Register terminals, update terminal configurations |
| `POS_REPORTS` | `ACCOUNTANT`, `MANAGER`, `OWNER` | View daily POS sales reports, cashier shift summaries |

Cross-tenant access attempts are strictly rejected with `HTTP 403 Forbidden`. Attempting to sell products or credit customers from another business tenant within the current checkout is rejected with `PRODUCT_NOT_FOUND` or `CUSTOMER_NOT_FOUND`.
