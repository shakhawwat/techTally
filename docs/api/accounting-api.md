# techyTally — Accounting API Specification

All accounting endpoints require:
1. Valid JWT Authentication (`Bearer <token>`).
2. Valid Business Tenant Membership with `accounting:read` permission.
3. Explicit Tenant Scoping via Route Parameter (`:businessId`) or Header (`x-business-id`).

---

## 1. List Chart of Accounts

**`GET /api/v1/businesses/:businessId/accounting/accounts`**

Query parameters:
- `accountType` (optional): Filter by `ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`.
- `isActive` (optional): Filter by `true` or `false`.

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "accounts": [
      {
        "id": "acc_mw6u7..._8fa2",
        "businessId": "biz_mw6gj..._df81",
        "accountCode": "1000",
        "name": "Cash on Hand",
        "accountType": "ASSET",
        "normalBalance": "DEBIT",
        "parentAccountId": null,
        "currency": "BDT",
        "isActive": true,
        "isSystemControlled": true,
        "description": "Physical cash held in cashbox drawer",
        "createdAt": "2026-11-07T14:00:00.000Z",
        "updatedAt": "2026-11-07T14:00:00.000Z"
      }
    ]
  },
  "meta": {
    "requestId": "4a71b80c-03c7-43cf-bc08-f14d8cf7102e",
    "timestamp": "2026-11-07T14:00:01.000Z"
  }
}
```

---

## 2. Get Account Balance

**`GET /api/v1/businesses/:businessId/accounting/accounts/:accountId/balance`**

Query parameters:
- `asOfDate` (optional): ISO date string (e.g. `2026-11-07`) to filter transactions up to that date.

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "balance": {
      "accountId": "acc_mw6u7..._8fa2",
      "accountCode": "1100",
      "accountName": "Accounts Receivable",
      "accountType": "ASSET",
      "normalBalance": "DEBIT",
      "currency": "BDT",
      "totalDebit": 100000,
      "totalCredit": 60000,
      "netBalance": 40000,
      "normalBalanceDirection": "DEBIT",
      "transactionCount": 2,
      "asOfDate": "2026-11-07"
    }
  },
  "meta": {
    "requestId": "94e63b65-66d4-42f1-aa1c-7729f2da51ec",
    "timestamp": "2026-11-07T14:00:02.000Z"
  }
}
```

---

## 3. List Journal Entries

**`GET /api/v1/businesses/:businessId/accounting/journals`**

Query parameters:
- `page` (optional): Default `1`.
- `limit` (optional): Default `20`, max `100`.
- `sourceType` (optional): Filter by source.
- `fromDate` / `toDate` (optional): Date range filter.

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "journals": [
      {
        "id": "jrn_mw6v2..._9b1a",
        "businessId": "biz_mw6gj..._df81",
        "entryNumber": 1,
        "transactionDate": "2026-11-07",
        "postingTimestamp": "2026-11-07T14:00:00.000Z",
        "sourceType": "SALE",
        "sourceReference": "INV-1001",
        "description": "Credit sale of goods",
        "currency": "BDT",
        "totalDebit": 100000,
        "totalCredit": 100000,
        "lines": [
          {
            "lineNumber": 1,
            "accountId": "acc_ar_...",
            "accountCode": "1100",
            "accountName": "Accounts Receivable",
            "debitAmount": 100000,
            "creditAmount": 0,
            "contactId": "cus_123"
          },
          {
            "lineNumber": 2,
            "accountId": "acc_rev_...",
            "accountCode": "4000",
            "accountName": "Sales Revenue",
            "debitAmount": 0,
            "creditAmount": 100000
          }
        ],
        "status": "POSTED",
        "createdAt": "2026-11-07T14:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    }
  },
  "meta": {
    "requestId": "507aee80-d222-43d5-ad0b-73b5cc900987",
    "timestamp": "2026-11-07T14:00:03.000Z"
  }
}
```

---

## 4. Get Trial Balance

**`GET /api/v1/businesses/:businessId/accounting/trial-balance`**

Query parameters:
- `asOfDate` (optional): Date limit for report.

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "trialBalance": {
      "businessId": "biz_mw6gj..._df81",
      "asOfDate": "2026-11-07",
      "currency": "BDT",
      "entries": [
        {
          "accountId": "acc_1000_...",
          "accountCode": "1000",
          "accountName": "Cash on Hand",
          "accountType": "ASSET",
          "debitBalance": 260000,
          "creditBalance": 0
        },
        {
          "accountId": "acc_1100_...",
          "accountCode": "1100",
          "accountName": "Accounts Receivable",
          "accountType": "ASSET",
          "debitBalance": 40000,
          "creditBalance": 0
        },
        {
          "accountId": "acc_3000_...",
          "accountCode": "3000",
          "accountName": "Owner Capital",
          "accountType": "EQUITY",
          "debitBalance": 0,
          "creditBalance": 200000
        },
        {
          "accountId": "acc_4000_...",
          "accountCode": "4000",
          "accountName": "Sales Revenue",
          "accountType": "INCOME",
          "debitBalance": 0,
          "creditBalance": 100000
        }
      ],
      "totalDebit": 300000,
      "totalCredit": 300000,
      "isBalanced": true
    }
  },
  "meta": {
    "requestId": "bf9253d8-fa96-4148-8df0-18451f04cf30",
    "timestamp": "2026-11-07T14:00:04.000Z"
  }
}
```
