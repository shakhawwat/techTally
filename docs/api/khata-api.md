# Digital Khata API Specification

Base Path: `/api/v1/businesses/:businessId/khata`

All endpoints require authentication and business tenant context. All monetary amounts are non-negative integer minor units (poisha).

---

## 1. Credit Sale (বাকিতে বিক্রি)

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/khata/credit-sales` (alias: `/credit-sale`)
- **Permission**: `khata:post`
- **Request Body**:
```json
{
  "contactId": "cnt_123",
  "amountMinor": 100000,
  "description": "বাকি বিক্রি - ১০ বস্তা চাল",
  "transactionDate": "2026-11-07T00:00:00.000Z",
  "idempotencyKey": "unique-client-uuid-1"
}
```
- **Response** (`201 Created`):
```json
{
  "success": true,
  "data": {
    "transaction": {
      "id": "kht_...",
      "journalId": "jrn_...",
      "entryNumber": 101,
      "transactionDate": "2026-11-07",
      "transactionType": "CREDIT_SALE",
      "description": "বাকি বিক্রি - ১০ বস্তা চাল",
      "amount": 100000,
      "moneyReceived": 0,
      "moneyPaid": 0,
      "runningBalance": 100000,
      "status": "POSTED",
      "createdAt": "2026-11-07T14:44:19.824Z"
    }
  }
}
```

---

## 2. Customer Collection (টাকা পেলাম / বাকি আদায়)

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/khata/collections` (alias: `/customer-collection`)
- **Permission**: `khata:post`
- **Request Body**:
```json
{
  "contactId": "cnt_123",
  "amountMinor": 60000,
  "description": "নগদ বাকি আদায়",
  "paymentMethod": "CASH",
  "idempotencyKey": "unique-client-uuid-2"
}
```
- **Behavior**: Rejects with `OVERPAYMENT_REJECTED` (`400 Bad Request`) if `amountMinor` exceeds current `receivableDue`.
- **Response** (`201 Created`): Returns transaction with updated `runningBalance: 40000`.

---

## 3. Supplier Credit Purchase (বাকিতে কিনলাম)

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/khata/credit-purchases` (alias: `/credit-purchase`)
- **Permission**: `khata:post`
- **Request Body**:
```json
{
  "contactId": "cnt_supp_1",
  "amountMinor": 80000,
  "description": "বাকি ক্রয় - পাইকারি চাল",
  "idempotencyKey": "unique-client-uuid-3"
}
```

---

## 4. Supplier Payment (টাকা দিলাম / বাকি পরিশোধ)

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/khata/supplier-payments` (alias: `/supplier-payment`)
- **Permission**: `khata:post`
- **Request Body**:
```json
{
  "contactId": "cnt_supp_1",
  "amountMinor": 50000,
  "description": "মহাজন বাকি পরিশোধ",
  "paymentMethod": "CASH",
  "idempotencyKey": "unique-client-uuid-4"
}
```
- **Behavior**: Rejects with `OVERPAYMENT_REJECTED` (`400 Bad Request`) if `amountMinor` exceeds current `payableDue`. Automatically allocates payment against open purchases via FIFO.

---

## 5. Opening Balances (প্রারম্ভিক বাকি / দেনা)

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/khata/opening-balances` (alias: `/opening-balance`)
- **Permission**: `khata:post`
- **Request Body**:
```json
{
  "contactId": "cnt_123",
  "balanceType": "RECEIVABLE",
  "amountMinor": 200000,
  "description": "পুরোনো খাতা থেকে আনীত বাকি"
}
```

---

## 6. Safe Reversal (লেনদেন বাতিল)

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/khata/reversals` (alias: `/reverse`)
- **Permission**: `khata:reverse`
- **Request Body**:
```json
{
  "transactionId": "kht_...",
  "reversalReason": "ভুল এন্ট্রি ছিল - গ্রাহক টাকা দেয়নি"
}
```
- **Behavior**: Posts a reversing accounting journal, marks the original transaction `REVERSED`, restores due balance, and deletes related payment allocations.

---

## 7. Contact Balance Summary

- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId/contacts/:contactId/balance` (alias: `/khata/contacts/:contactId/balance`)
- **Permission**: `khata:read`
- **Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "balance": {
      "contactId": "cnt_123",
      "displayName": "রহিম ট্রেডার্স",
      "contactType": "CUSTOMER",
      "currency": "BDT",
      "receivableDue": 40000,
      "payableDue": 0,
      "netDue": 40000,
      "transactionCount": 2,
      "lastTransactionDate": "2026-11-07T14:44:19.824Z"
    }
  }
}
```

---

## 8. Chronological Statement

- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId/contacts/:contactId/statement?fromDate=2026-11-01&toDate=2026-11-30`
- **Permission**: `khata:read`
- **Response** (`200 OK`): Returns entries with running balances and opening/closing balances.

---

## 9. Khata Dashboard Summary

- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId/khata/summary`
- **Permission**: `khata:read`
- **Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "summary": {
      "businessId": "biz_...",
      "currency": "BDT",
      "totalReceivables": 140000,
      "totalPayables": 30000,
      "netBalance": 110000,
      "customerCount": 4,
      "supplierCount": 2,
      "activeDebtorsCount": 2,
      "activeCreditorsCount": 1,
      "recentTransactions": [ ... ]
    }
  }
}
```
