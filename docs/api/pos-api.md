# POS & Retail Checkout REST API Reference

All POS endpoints are mounted under `${env.API_PREFIX}/businesses/:businessId/pos`.
All requests require Bearer token authentication in the `Authorization` header.

---

## 1. Product Search & Catalog Lookup

### `GET /businesses/:businessId/pos/products`
Searches active products by SKU, barcode, English name, or Bengali name with real-time stock on hand.

- **Required Permission**: `POS_READ`
- **Query Parameters**:
  - `q` (string, optional): Search keyword or scanned barcode/SKU.
  - `limit` (number, default: 50): Max products to return.
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": [
    {
      "id": "prod_12345",
      "name": "Miniket Rice 25kg",
      "nameBn": "মিনিকেট চাল ২৫কেজি",
      "sku": "RICE-MINI-25",
      "barcode": "8941234567890",
      "sellingPriceMinor": 220000,
      "purchasePriceMinor": 195000,
      "availableStock": 48,
      "unit": "BAG",
      "productType": "PHYSICAL",
      "status": "ACTIVE"
    }
  ]
}
```

---

## 2. Smart Cart Calculation (Non-Mutating)

### `POST /businesses/:businessId/pos/cart/calculate`
Calculates line discounts, order discounts, taxes, grand total, and change due without modifying any database records.

- **Required Permission**: `POS_CHECKOUT`
- **Request Body**:
```json
{
  "lineItems": [
    {
      "productPublicId": "prod_12345",
      "quantity": 2,
      "unitPriceMinor": 220000,
      "discountMinor": 5000
    }
  ],
  "discountMinor": 10000,
  "paymentType": "CASH",
  "amountTenderedMinor": 500000
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "subtotalMinor": 440000,
    "discountMinor": 20000,
    "taxMinor": 0,
    "totalMinor": 420000,
    "amountTenderedMinor": 500000,
    "changeDueMinor": 80000,
    "isValid": true,
    "lineResults": [
      {
        "productPublicId": "prod_12345",
        "productName": "Miniket Rice 25kg",
        "sku": "RICE-MINI-25",
        "quantity": 2,
        "unitPriceMinor": 220000,
        "lineDiscountMinor": 5000,
        "lineTotalMinor": 430000,
        "availableStock": 48,
        "isStockAvailable": true
      }
    ]
  }
}
```

---

## 3. Retail Checkout

### `POST /businesses/:businessId/pos/checkout`
Executes an atomic retail checkout, deducting stock, issuing sales invoice, posting accounting journals, and updating cashier session.

- **Required Permission**: `POS_CHECKOUT`
- **Headers**:
  - `x-idempotency-key` (optional): Unique key for safe client retry.
- **Request Body**:
```json
{
  "terminalPublicId": "trm_123",
  "customerPublicId": "cnt_cust456",
  "checkoutType": "CASH",
  "lineItems": [
    {
      "productPublicId": "prod_12345",
      "quantity": 1,
      "unitPriceMinor": 220000,
      "discountMinor": 0
    }
  ],
  "orderDiscountMinor": 0,
  "amountTenderedMinor": 250000,
  "notes": "Counter sale"
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "data": {
    "id": "pchk_7890",
    "receiptNumber": "RCP-20261108-00001",
    "invoicePublicId": "sinv_4567",
    "invoiceNumber": "SALE-2026-000001",
    "checkoutType": "CASH",
    "subtotalMinor": 220000,
    "discountMinor": 0,
    "totalMinor": 220000,
    "paidAmountMinor": 220000,
    "changeDueMinor": 30000,
    "remainingBalanceMinor": 0,
    "itemsCount": 1,
    "items": [...],
    "receipt": {
      "receiptNumber": "RCP-20261108-00001",
      "businessName": "Grocery Shop",
      "invoiceNumber": "SALE-2026-000001",
      "checkoutType": "CASH",
      "grandTotalMinor": 220000,
      "paidAmountMinor": 220000,
      "changeDueMinor": 30000,
      "cashierName": "Kamal Hossain",
      "printedAt": "2026-11-08T06:00:00.000Z"
    }
  }
}
```

---

## 4. Receipts & Transactions

### `GET /businesses/:businessId/pos/receipts/:receiptNumber`
Retrieves receipt data by formatted receipt number.
- **Required Permission**: `POS_READ`

### `GET /businesses/:businessId/pos/transactions`
Lists POS checkouts with pagination and date filters.
- **Required Permission**: `POS_READ`

### `GET /businesses/:businessId/pos/transactions/:id`
Retrieves a single POS checkout record.
- **Required Permission**: `POS_READ`

---

## 5. Terminal & Session Management

### `POST /businesses/:businessId/pos/terminals`
Registers a new POS checkout terminal counter.
- **Required Permission**: `POS_MANAGE`

### `GET /businesses/:businessId/pos/terminals`
Lists all terminals for the business.
- **Required Permission**: `POS_READ`

### `POST /businesses/:businessId/pos/sessions/open`
Opens a new cashier shift session.
- **Required Permission**: `POS_SESSIONS`
- **Request Body**:
```json
{
  "terminalPublicId": "trm_123",
  "openingCashMinor": 500000
}
```

### `POST /businesses/:businessId/pos/sessions/close`
Closes the active cashier shift session.
- **Required Permission**: `POS_SESSIONS`
- **Request Body**:
```json
{
  "sessionPublicId": "pses_123",
  "closingCashMinor": 720000,
  "closingNote": "Shift reconciled cleanly"
}
```

### `GET /businesses/:businessId/pos/sessions/active`
Retrieves the currently open session for the authenticated cashier.
- **Required Permission**: `POS_SESSIONS`

---

## 6. Daily Reports & Shift Summary

### `GET /businesses/:businessId/pos/summary`
Returns today's high-level sales count, total volume, cash, and credit totals.
- **Required Permission**: `POS_READ`

### `GET /businesses/:businessId/pos/reports/daily?date=YYYY-MM-DD`
Returns a detailed daily closing report including payment breakdown, sales by cashier, top-selling products, and shift reconciliation.
- **Required Permission**: `POS_REPORTS`
