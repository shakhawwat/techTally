# Financial Reporting & Analytics REST API Specification

**Base URL:** `http://127.0.0.1:4000/api/v1/businesses/:businessId/reports`  
**Authentication:** Bearer JWT in `Authorization` header (`Bearer <token>`)  
**Permissions Required:** `REPORTS_READ`, `REPORTS_FINANCIAL`, `REPORTS_OWNER`, `REPORTS_EXPORT`  

---

## 1. Endpoints Overview

| Method | Endpoint | Permission | Query Parameters | Description |
|:---|:---|:---|:---|:---|
| `GET` | `/dashboard` | `REPORTS_OWNER` | None | Executive owner dashboard (12 high-level business KPIs) |
| `GET` | `/profit-loss` | `REPORTS_FINANCIAL` | `preset`, `startDate`, `endDate`, `timezone`, `format` | Profit & Loss Statement (JSON / CSV) |
| `GET` | `/balance-sheet` | `REPORTS_FINANCIAL` | `asOfDate`, `timezone`, `format` | Balance Sheet Statement (JSON / CSV) |
| `GET` | `/cash-flow` | `REPORTS_FINANCIAL` | `preset`, `startDate`, `endDate`, `timezone` | Cash Movement & Liquidity Report |
| `GET` | `/trial-balance` | `REPORTS_FINANCIAL` | `asOfDate`, `timezone`, `format` | Trial Balance & GL Equality Verification |
| `GET` | `/general-ledger` | `REPORTS_FINANCIAL` | `accountCode`*, `preset`, `startDate`, `endDate`, `timezone` | Chronological General Ledger Account Activity |
| `GET` | `/receivables` | `REPORTS_READ` | `asOfDate`, `timezone`, `format` | Customer Accounts Receivable & Aging Buckets |
| `GET` | `/payables` | `REPORTS_READ` | `asOfDate`, `timezone`, `format` | Supplier Accounts Payable & Bill Aging |
| `GET` | `/sales` | `REPORTS_READ` | `preset`, `startDate`, `endDate`, `timezone` | Sales Invoicing & POS Analytical Trends |
| `GET` | `/purchases` | `REPORTS_READ` | `preset`, `startDate`, `endDate`, `timezone` | Supplier Purchases & Inward Movement Analytics |
| `GET` | `/inventory` | `REPORTS_READ` | `asOfDate`, `timezone` | Inventory Valuation & Stock Alerts |
| `GET` | `/reconciliation` | `REPORTS_FINANCIAL` | `asOfDate`, `timezone` | 7-Point Audit Subledger Reconciliation |

---

## 2. Request & Response Examples

### 2.1 GET `/reports/dashboard`
**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "businessId": "biz_mw7d1fzj_cfc25e66c545fa2a",
    "currency": "BDT",
    "asOfDate": "2026-11-08",
    "timezone": "Asia/Dhaka",
    "generatedAt": "2026-11-08T04:56:49.880Z",
    "metrics": {
      "todaySalesRevenueMinor": 80000,
      "totalRevenueMinor": 80000,
      "todayGrossProfitMinor": 30000,
      "currentCashBalanceMinor": 90000,
      "totalReceivablesMinor": 50000,
      "totalPayablesMinor": 80000,
      "inventoryValuationMinor": 570000,
      "activeDebtorsCount": 1,
      "activeCreditorsCount": 1,
      "lowStockItemsCount": 0,
      "outOfStockItemsCount": 0,
      "isAuditReconciled": true
    },
    "salesTrend": [],
    "topSellingProducts": [],
    "lowStockAlerts": []
  },
  "meta": {
    "requestId": "2f62776c-38fa-4e78-98e3-097ecbfcaeef",
    "timestamp": "2026-11-08T04:56:49.894Z"
  }
}
```

---

### 2.2 GET `/reports/profit-loss?format=csv`
**Response Headers:**
- `Content-Type: text/csv; charset=utf-8`
- `Content-Disposition: attachment; filename="profit-loss-2026-11-01.csv"`

**Response Body (UTF-8 BOM + Sanitized CSV):**
```csv
Category,Account Code,Account Name,Amount (BDT)
Revenue,4000,চাল বিক্রয়,800.00
Total Revenue,,,800.00
Cost of Goods Sold,5000,বিক্রিত পণ্যের ব্যয়,500.00
Total COGS,,,500.00
Gross Profit,,,300.00
Total Operating Expenses,,,0.00
Net Profit,,,300.00
```

---

### 2.3 GET `/reports/reconciliation`
**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "businessId": "biz_mw7d1fzj_cfc25e66c545fa2a",
    "asOfDate": "2026-11-08",
    "isBalanced": true,
    "auditStatus": "BALANCED",
    "checks": [
      {
        "checkName": "TRIAL_BALANCE_EQUALITY",
        "isMatched": true,
        "differenceMinor": 0
      },
      {
        "checkName": "BALANCE_SHEET_EQUATION",
        "isMatched": true,
        "differenceMinor": 0
      },
      {
        "checkName": "CASHBOX_VS_GL_1000",
        "isMatched": true,
        "differenceMinor": 0
      },
      {
        "checkName": "ACCOUNTS_RECEIVABLE_VS_GL_1100",
        "isMatched": true,
        "differenceMinor": 0
      },
      {
        "checkName": "ACCOUNTS_PAYABLE_VS_GL_2000",
        "isMatched": true,
        "differenceMinor": 0
      },
      {
        "checkName": "INVENTORY_VALUATION_VS_GL_1200",
        "isMatched": true,
        "differenceMinor": 0
      },
      {
        "checkName": "POS_REVENUE_VS_SALES_INVOICES",
        "isMatched": true,
        "differenceMinor": 0
      }
    ]
  }
}
```
