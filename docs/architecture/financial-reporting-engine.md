# Financial Reporting & Business Analytics Engine Architecture

**Product:** techyTally  
**Company:** Techy Fellow Limited  
**Module:** Phase 03 / Step 01 — Business Reports & Financial Analytics Backend  
**Status:** Production Ready  

---

## 1. Architectural Overview & Design Philosophy

The **techyTally Financial Reporting and Business Analytics Engine** provides high-precision, multi-tenant financial reporting and business intelligence for micro, small, and medium retail enterprises (SMEs) in Bangladesh.

### Core Architectural Axioms
1. **Authoritative Subsystem Sourcing:** Reports never invent an isolated or parallel ledger. All financial metrics derive directly from the authoritative append-only **General Ledger (`journal_entries`)**, verified **Digital Khata (`khata_transactions`)**, **Cashbox**, **Inventory movements**, **Sales invoices**, **Purchase bills**, and **POS checkouts**.
2. **Read-Only Non-Mutating Execution:** All report queries are strictly read-only aggregations. No financial transactions, journal postings, stock deductions, or balance updates occur as a side-effect of generating a report.
3. **Integer Minor Unit Currency (Poisha):** Zero floating-point arithmetic is permitted in financial calculations. All monetary numbers represent integer poisha minor units (\(100\text{ poisha} = 1\text{ BDT}\)), preventing rounding discrepancies and accumulator drift.
4. **Multi-Tenant Strict Isolation:** Every reporting query enforces explicit tenant scoping via `businessPublicId` or `businessId`. Cross-tenant queries are blocked at both middleware (`requireTenant`) and service aggregation layer.
5. **Timezone Determinism:** Reporting period boundaries strictly calculate UTC timestamps using the business's configured timezone (default: `Asia/Dhaka`, UTC+06:00) with inclusive `23:59:59.999` end-of-day cutoffs.

---

## 2. Reporting Component Topology

```
+-----------------------------------------------------------------------------------+
|                            Reports REST API Layer                                 |
|                       /api/v1/businesses/:businessId/reports/*                    |
+-----------------------------------------------------------------------------------+
       | (requireAuth & requireTenant: REPORTS_READ, REPORTS_FINANCIAL, REPORTS_OWNER)
       v
+-----------------------------------------------------------------------------------+
|                        Reports Controller & Period Helper                         |
|     (PeriodHelper: Timezone-aware date parsing, Asia/Dhaka UTC boundary math)     |
+-----------------------------------------------------------------------------------+
       |
       +---> ProfitLossReportService (Revenue, COGS, Gross Profit, Expenses, Net Profit)
       +---> BalanceSheetReportService (Assets = Liabilities + Equity balance check)
       +---> CashFlowReportService (Opening cash, Inflows, Outflows, Net movement)
       +---> TrialBalanceReportService (Debits == Credits equality verification)
       +---> GeneralLedgerReportService (Account chronological ledger & running balances)
       +---> ReceivablesReportService (Customer aging buckets: 1-30, 31-60, 61-90, 90+)
       +---> PayablesReportService (Supplier aging buckets & bill linkage)
       +---> SalesAnalyticsService (Revenue, cash vs credit, customer & product analytics)
       +---> PurchaseAnalyticsService (Purchases by supplier, inventory vs expense)
       +---> InventoryAnalyticsService (Stock quantity, valuation & GL 1200 reconciliation)
       +---> OwnerDashboardService (12 executive KPIs aggregated in single read-only call)
       +---> ReportReconciliationService (7 automated integrity checks across ledgers)
       +---> ReportExportService (RFC 4180 CSV with UTF-8 BOM and formula sanitization)
       |
       v
+-----------------------------------------------------------------------------------+
|                 Authoritative Data Stores (MongoDB Replica Set)                    |
|   journal_entries | accounts | sales_invoices | purchase_invoices | stock_items   |
|   contacts        | khata_transactions       | cashbox_balances  | pos_sessions  |
+-----------------------------------------------------------------------------------+
```

---

## 3. Financial Statements Implementation

### 3.1 Profit & Loss Statement (`ProfitLossReportService`)
Calculates period performance across the primary nominal accounts:
- **Operating Revenue (Account 4000):** Aggregated credits minus contra-revenue debits (Sales Returns 4100).
- **Cost of Goods Sold (Account 5000):** Debits minus credits posted upon inventory issue.
- **Gross Profit:** \(\text{Operating Revenue} - \text{COGS}\).
- **Operating Expenses (Accounts 6000-6999):** Debits minus credits for rent, utilities, salaries, and fees.
- **Net Operating Income:** \(\text{Gross Profit} - \text{Operating Expenses}\).
- **Net Profit:** \(\text{Net Operating Income} + \text{Other Income} - \text{Other Expenses}\).

### 3.2 Balance Sheet (`BalanceSheetReportService`)
Generates an As-Of snapshot of financial position:
- **Assets (Accounts 1000-1999):** Cash on Hand (`1000`), Bank (`1010`), Payment Clearing (`1020`), Accounts Receivable (`1100`), and Inventory (`1200`).
- **Liabilities (Accounts 2000-2999):** Accounts Payable (`2000`), Sales Tax/VAT Payable (`2100`).
- **Equity (Accounts 3000-3999):** Contributed Capital (`3000`), Opening Balance Equity (`3900`), less Owner Drawings (`3100`), plus Retained Earnings (`3200`).
- **Dynamic Current Period Earnings:** Unclosed net income from inception up to the As-Of cutoff is dynamically added to equity without requiring artificial closing entries or ledger mutations.
- **Accounting Equation Assertion:** Verifies \(\text{Assets} = \text{Liabilities} + \text{Equity}\) with exact zero discrepancy.

### 3.3 Cash Flow & Movement Report (`CashFlowReportService`)
- Computes opening cash balance strictly prior to period start.
- Categorizes all cash debits as inflows (Customer collections, cash sales, capital injections).
- Categorizes all cash credits as outflows (Supplier payments, inventory cash purchases, expenses).
- Reconciles closing cash with General Ledger cash account balance.

### 3.4 Trial Balance Verification (`TrialBalanceReportService`)
Extracts net debit and net credit balances across all active accounts and proves \(\sum \text{Debits} = \sum \text{Credits}\).

---

## 4. Multi-Tenant Role-Based Access Control (RBAC)

Reporting endpoints are guarded by granular permissions defined in `@techytally/contracts`:
- `REPORTS_READ`: Granted to `OWNER`, `MANAGER`, `ACCOUNTANT`, and `VIEWER`. Enables viewing standard analytical reports.
- `REPORTS_FINANCIAL`: Granted to `OWNER`, `MANAGER`, and `ACCOUNTANT`. Enables Profit & Loss, Balance Sheet, Cash Movement, and Trial Balance.
- `REPORTS_OWNER`: Granted exclusively to `OWNER`. Enables Owner Dashboard with executive profit and capital metrics.
- `REPORTS_EXPORT`: Granted to `OWNER`, `MANAGER`, and `ACCOUNTANT`. Enables CSV data exports.

Cashiers (`BusinessRole.CASHIER`) are strictly forbidden (HTTP 403) from executive financial statements and owner dashboards.
