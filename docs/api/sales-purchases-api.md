# Sales, Purchases & Invoices API Reference

All endpoints are prefixed by `/api/v1/businesses/:businessId` and require Bearer token authentication and tenant authorization permissions.

---

## 1. Sales Invoices API

### POST `/sales/invoices`
Create a new sales invoice as a DRAFT or immediately ISSUED.
- **Permission**: `SALES_CREATE`
- **Headers**:
  - `Authorization: Bearer <token>`
  - `x-idempotency-key: <optional_key>`
- **Request Body**:
```json
{
  "customerPublicId": "cnt_...",
  "customerName": "Walking Customer",
  "invoiceDate": "2026-11-08T00:00:00.000Z",
  "dueDate": "2026-11-15T00:00:00.000Z",
  "paymentType": "CREDIT",
  "issueImmediately": true,
  "discountMinor": 5000,
  "lineItems": [
    {
      "productPublicId": "prd_...",
      "quantity": 10,
      "unitPriceMinor": 8000
    }
  ]
}
```
- **Response**: `201 Created` (`ApiResponse<SalesInvoicePublic>`)

---

### GET `/sales/invoices`
List sales invoices with filtering and pagination.
- **Permission**: `SALES_READ`
- **Query Parameters**:
  - `status`: `DRAFT` | `ISSUED` | `VOID`
  - `paymentStatus`: `UNPAID` | `PARTIALLY_PAID` | `PAID`
  - `paymentType`: `CASH` | `CREDIT`
  - `customerPublicId`: string
  - `search`: string (matches invoiceNumber or customerName)
  - `page`: number (default: 1)
  - `limit`: number (default: 20, max: 100)
- **Response**: `200 OK`

---

### GET `/sales/invoices/:invoiceId`
Fetch a single sales invoice by public ID.
- **Permission**: `SALES_READ`
- **Response**: `200 OK` (`ApiResponse<SalesInvoicePublic>`)

---

### PATCH `/sales/invoices/:invoiceId`
Update a DRAFT sales invoice. (Rejects with error if invoice is already ISSUED).
- **Permission**: `SALES_CREATE`
- **Response**: `200 OK` (`ApiResponse<SalesInvoicePublic>`)

---

### POST `/sales/invoices/:invoiceId/issue`
Issue a DRAFT sales invoice. Deducts stock, creates stock movements, and posts double-entry journals.
- **Permission**: `SALES_ISSUE`
- **Response**: `200 OK` (`ApiResponse<SalesInvoicePublic>`)

---

### POST `/sales/invoices/:invoiceId/payments` (or `/payment`)
Record customer payment collection against an issued sales invoice.
- **Permission**: `SALES_ISSUE`
- **Request Body**:
```json
{
  "amountMinor": 30000,
  "paymentMethod": "CASH",
  "paymentDate": "2026-11-08T00:00:00.000Z",
  "description": "Partial payment",
  "receiptNumber": "RCT-001"
}
```
- **Response**: `200 OK` (`ApiResponse<SalesInvoicePublic>`)

---

### GET `/sales/summary`
Get high-level sales KPI metrics and invoice counts.
- **Permission**: `SALES_READ`
- **Response**: `200 OK` (`ApiResponse<SalesSummaryPublic>`)

---

## 2. Purchase Invoices API

### POST `/purchases/invoices`
Create a new purchase invoice as a DRAFT or immediately ISSUED.
- **Permission**: `PURCHASES_CREATE`
- **Headers**:
  - `Authorization: Bearer <token>`
  - `x-idempotency-key: <optional_key>`
- **Request Body**:
```json
{
  "supplierPublicId": "cnt_...",
  "supplierInvoiceReference": "BILL-001",
  "purchaseDate": "2026-11-08T00:00:00.000Z",
  "dueDate": "2026-11-23T00:00:00.000Z",
  "paymentType": "CREDIT",
  "issueImmediately": true,
  "lineItems": [
    {
      "productPublicId": "prd_...",
      "quantity": 20,
      "unitPriceMinor": 6000
    }
  ]
}
```
- **Response**: `201 Created` (`ApiResponse<PurchaseInvoicePublic>`)

---

### GET `/purchases/invoices`
List purchase invoices with filtering and pagination.
- **Permission**: `PURCHASES_READ`
- **Response**: `200 OK`

---

### GET `/purchases/invoices/:invoiceId`
Fetch a single purchase invoice by public ID.
- **Permission**: `PURCHASES_READ`
- **Response**: `200 OK`

---

### PATCH `/purchases/invoices/:invoiceId`
Update a DRAFT purchase invoice.
- **Permission**: `PURCHASES_CREATE`
- **Response**: `200 OK`

---

### POST `/purchases/invoices/:invoiceId/issue`
Issue a DRAFT purchase invoice. Increments stock, recalculates WAC, and posts inventory journals.
- **Permission**: `PURCHASES_ISSUE`
- **Response**: `200 OK`

---

### POST `/purchases/invoices/:invoiceId/payments` (or `/payment`)
Record payment payout to a supplier against an issued purchase invoice.
- **Permission**: `PURCHASES_ISSUE`
- **Request Body**:
```json
{
  "amountMinor": 40000,
  "paymentMethod": "CASH",
  "description": "Supplier partial payment"
}
```
- **Response**: `200 OK` (`ApiResponse<PurchaseInvoicePublic>`)

---

### GET `/purchases/summary`
Get high-level purchases KPI metrics and invoice counts.
- **Permission**: `PURCHASES_READ`
- **Response**: `200 OK` (`ApiResponse<PurchasesSummaryPublic>`)

---

## 3. Invoice Overview & Outstanding API

### GET `/invoices/outstanding`
Aggregated customer receivables and supplier payables across all open invoices.
- **Permission**: `INVOICES_READ`
- **Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "totalReceivablesMinor": 50000,
    "totalPayablesMinor": 80000,
    "outstandingSalesInvoices": [...],
    "outstandingPurchaseInvoices": [...]
  }
}
```

---

### GET `/invoices/recent`
Most recent sales and purchase invoices across the business.
- **Permission**: `INVOICES_READ`
- **Query Parameter**: `limit` (default: 10, max: 50)
- **Response**: `200 OK`
