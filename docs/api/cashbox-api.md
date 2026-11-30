# Cashbox HTTP API Documentation

All routes require bearer authentication (`Authorization: Bearer <token>`) and tenant context headers (`x-business-id` or `:businessId` path parameter). Base prefix: `/api/v1`.

## Endpoints Summary

### 1. Cashbox Summary
- **Endpoint**: `GET /api/v1/businesses/:businessId/cashbox/summary`
- **Permission**: `CASHBOX_READ`
- **Response**:
```json
{
  "success": true,
  "data": {
    "businessId": "biz_...",
    "currency": "BDT",
    "currentCashBalancePoisha": 140000,
    "todayInflowPoisha": 160000,
    "todayOutflowPoisha": 20000,
    "todayNetCashflowPoisha": 140000,
    "activeSession": null,
    "lastClosedSession": { ... },
    "asOfTimestamp": "2026-11-08T02:50:00.000Z"
  }
}
```

### 2. Cash Drawer Session Management
- **Open Session**: `POST /api/v1/businesses/:businessId/cashbox/sessions/open`
  - **Permission**: `CASHBOX_MANAGE`
  - **Body**: `{ "openingCountedPoisha": 100000, "openingNotes": "Morning count" }`
- **Close Session**: `POST /api/v1/businesses/:businessId/cashbox/sessions/:sessionId/close`
  - **Permission**: `CASHBOX_RECONCILE`
  - **Body**: `{ "closingCountedPoisha": 139000, "closingNotes": "End of day count", "reconciliationNotes": "৳10 short" }`
- **Get Current Session**: `GET /api/v1/businesses/:businessId/cashbox/sessions/current`
- **List Sessions**: `GET /api/v1/businesses/:businessId/cashbox/sessions?page=1&limit=20`

### 3. Financial Cash Transactions
- **Record Cash Income**: `POST /api/v1/businesses/:businessId/cashbox/income`
  - **Permission**: `CASHBOX_POST`
  - **Body**: `{ "amountPoisha": 50000, "description": "Counter cash sale", "payerName": "Customer" }`
- **Record Cash Expense**: `POST /api/v1/businesses/:businessId/cashbox/expenses`
  - **Permission**: `CASHBOX_POST`
  - **Body**: `{ "amountPoisha": 20000, "description": "Office tea", "categoryCode": "SNACKS", "payeeName": "Tea Stall" }`
- **Owner Capital Deposit**: `POST /api/v1/businesses/:businessId/cashbox/capital/deposit`
  - **Permission**: `CASHBOX_POST`
  - **Body**: `{ "amountPoisha": 100000, "description": "Owner capital injection" }`
- **Owner Cash Withdrawal**: `POST /api/v1/businesses/:businessId/cashbox/capital/withdraw`
  - **Permission**: `CASHBOX_POST`
  - **Body**: `{ "amountPoisha": 30000, "description": "Owner personal drawings" }`
- **Bank-Cash Transfers**: `POST /api/v1/businesses/:businessId/cashbox/transfers`
  - **Permission**: `CASHBOX_POST`
  - **Body**: `{ "direction": "CASH_TO_BANK", "amountPoisha": 60000, "description": "Bank deposit" }`

### 4. Cash Transactions Ledger & Reversal
- **List Transactions**: `GET /api/v1/businesses/:businessId/cashbox/transactions?page=1&limit=50`
  - Merges direct cash vouchers and Khata collections/payments affecting Account `1000` with running balances.
- **Reverse Cash Voucher**: `POST /api/v1/businesses/:businessId/cashbox/vouchers/:voucherId/reverse`
  - **Permission**: `CASHBOX_REVERSE`
  - **Body**: `{ "reason": "Duplicate transaction entry" }`
- **List Expense Categories**: `GET /api/v1/businesses/:businessId/cashbox/categories`
