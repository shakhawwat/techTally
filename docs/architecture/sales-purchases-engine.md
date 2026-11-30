# Sales, Purchases & Invoice Management Architecture

## 1. Overview & Business Domain
The Sales and Purchases Engine in `services/api/src/modules/sales/`, `services/api/src/modules/purchases/`, and `services/api/src/modules/invoices/` provides a resilient commercial transaction processing system for micro, small, and medium businesses in Bangladesh.

The engine establishes a single authoritative financial ledger orchestrating:
1. **Sales Invoices**: Cash sales and credit customer receivables with automatic COGS postings and stock deduction.
2. **Purchase Invoices**: Cash purchases, credit supplier payables, physical stock receipts (with WAC recalculation), and non-stock operating expenses.
3. **Invoice Number Sequences**: Atomic, gapless sequential invoice numbers formatted by year (`SALE-YYYY-XXXXXX`, `PUR-YYYY-XXXXXX`).
4. **Digital Khata Subledger Integration**: Dynamic receivables/payables attribution without duplicate accounting ledgers.
5. **Cashbox Cash Management Integration**: Atomic creation of cash vouchers (`CashVoucherModel`) reflecting cash sales, cash purchases, and invoice collections/payments.
6. **Authoritative Double-Entry General Ledger**: Every issued commercial invoice and payment posts balanced journals (DR = CR) in integer minor units (poisha).

---

## 2. Commercial Lifecycle & State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create Invoice (issueImmediately=false)
    [*] --> ISSUED: Create Invoice (issueImmediately=true)
    
    DRAFT --> ISSUED: POST /issue
    DRAFT --> DRAFT: PATCH /invoices/:id (edit line items, discounts)
    
    state ISSUED {
        [*] --> UNPAID: Credit Invoice
        [*] --> PAID: Cash Invoice
        UNPAID --> PARTIALLY_PAID: Record Partial Payment
        PARTIALLY_PAID --> PARTIALLY_PAID: Additional Payment
        PARTIALLY_PAID --> PAID: Final Settlement Payment
    }
```

### Invoice Immutability Rules
- **DRAFT**: Editable line items, quantities, prices, and discounts. No accounting journals or inventory movements are created.
- **ISSUED**: Completely immutable header and line item totals. Financial journals and stock movements are permanently posted. Modifications are strictly rejected with `IMMUTABLE_INVOICE`.

---

## 3. Double-Entry Accounting Matrix

### A. Sales Transactions

| Event | Payment Type | Accounts Debited (DR) | Accounts Credited (CR) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Sales Issue (Revenue)** | CASH | 1000 Cash on Hand | 4000 Sales Revenue | Single journal for revenue recognition |
| **Sales Issue (Revenue)** | CREDIT | 1100 Accounts Receivable | 4000 Sales Revenue | Attributed to Customer Contact |
| **Sales Issue (COGS)** | ANY | 5000 Cost of Goods Sold | 1200 Inventory Asset | Posted only if physical tracked goods sold |
| **Customer Payment** | CASH | 1000 Cash on Hand | 1100 Accounts Receivable | Creates Cashbox CashVoucher (`KHATA_COLLECTION`) |
| **Customer Payment** | BANK | 1010 Bank Account | 1100 Accounts Receivable | Clears AR balance in GL and Khata |

### B. Purchase Transactions

| Event | Payment Type | Accounts Debited (DR) | Accounts Credited (CR) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Stock Purchase** | CASH | 1200 Inventory Asset | 1000 Cash on Hand | Increases inventory asset; creates Cashbox CashVoucher (`EXPENSE`) |
| **Stock Purchase** | CREDIT | 1200 Inventory Asset | 2000 Accounts Payable | Attributed to Supplier Contact |
| **Expense Purchase** | CASH / CREDIT | 6000 Operating Expenses | 1000 Cash / 2000 AP | For non-stock consumables or utility bills |
| **Supplier Payment** | CASH | 2000 Accounts Payable | 1000 Cash on Hand | Creates Cashbox CashVoucher (`KHATA_PAYMENT`) |
| **Supplier Payment** | BANK | 2000 Accounts Payable | 1010 Bank Account | Clears AP balance in GL and Khata |

---

## 4. Cross-Module Orchestration Pattern

```mermaid
sequenceDiagram
    participant Client
    participant SalesService
    participant Inventory
    participant Accounting
    participant Khata
    participant Cashbox

    Client->>SalesService: POST /sales/invoices (issueImmediately=true)
    activate SalesService
    SalesService->>SalesService: Generate gapless invoice number (SALE-YYYY-XXXXXX)
    SalesService->>Inventory: Deduct stock on hand & calculate line COGS
    SalesService->>Accounting: Post Revenue Journal (DR Cash/AR, CR Revenue)
    SalesService->>Accounting: Post COGS Journal (DR COGS, CR Inventory Asset)
    alt Credit Sale
        SalesService->>Khata: Append KhataTransaction (CREDIT_SALE)
    else Cash Sale
        SalesService->>Cashbox: Create CashVoucher (INCOME)
    end
    SalesService-->>Client: 201 Created (SalesInvoicePublic)
    deactivate SalesService
```

---

## 5. Non-Negotiable Financial Guarantees
1. **Integer Minor Currency Units**: Every financial amount is stored and calculated in Bangladeshi poisha ($1\text{ BDT} = 100\text{ poisha}$). Floating-point currency arithmetic is strictly disallowed.
2. **Single Accounting Ledger**: Digital Khata and Cashbox do not maintain competing balance ledgers. Balances are derived dynamically from Account `1000` (Cash), Account `1100` (Receivables), and Account `2000` (Payables).
3. **Multi-Tenant Isolation**: Every query and transaction is scoped by `businessPublicId`. Cross-tenant references are rejected.
4. **Idempotency Protection**: Every transactional command supports `x-idempotency-key` with compound unique indexing, preventing duplicate invoice numbers or journals upon network retry.
