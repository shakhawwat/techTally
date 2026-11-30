# Contacts API Specification

Base Path: `/api/v1/businesses/:businessId/contacts`

All endpoints require standard `Bearer <access_token>` in the `Authorization` header and active business membership.

---

## 1. Create Contact

- **Method**: `POST`
- **Path**: `/api/v1/businesses/:businessId/contacts`
- **Permission**: `contacts:manage`
- **Request Body**:
```json
{
  "displayName": "রহিম ট্রেডার্স",
  "contactType": "CUSTOMER",
  "phone": "০১৭১১২২৩৩৪৪",
  "address": "মিরপুর-১০, ঢাকা",
  "notes": "নিয়মিত ক্রেতা",
  "creditLimitMinor": 5000000
}
```
- **Response** (`201 Created`):
```json
{
  "success": true,
  "data": {
    "contact": {
      "id": "cnt_mw6ilaq0_74a88b5f09c35482",
      "businessId": "biz_...",
      "contactType": "CUSTOMER",
      "displayName": "রহিম ট্রেডার্স",
      "phone": "০১৭১১২২৩৩৪৪",
      "phoneNormalized": "+8801711223344",
      "address": "মিরপুর-১০, ঢাকা",
      "notes": "নিয়মিত ক্রেতা",
      "creditLimitMinor": 5000000,
      "status": "active",
      "createdAt": "2026-11-07T14:44:19.789Z",
      "updatedAt": "2026-11-07T14:44:19.789Z"
    }
  },
  "meta": { "requestId": "req_...", "timestamp": "..." }
}
```

---

## 2. List Contacts

- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId/contacts?contactType=CUSTOMER&search=রহিম&page=1&limit=20`
- **Permission**: `contacts:read`
- **Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "contacts": [ ... ],
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  },
  "meta": { "requestId": "req_...", "timestamp": "..." }
}
```

---

## 3. Get Contact by ID

- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId/contacts/:contactId`
- **Permission**: `contacts:read`
- **Response** (`200 OK`):
```json
{
  "success": true,
  "data": {
    "contact": { "id": "cnt_...", ... }
  },
  "meta": { "requestId": "req_...", "timestamp": "..." }
}
```

---

## 4. Update Contact

- **Method**: `PATCH`
- **Path**: `/api/v1/businesses/:businessId/contacts/:contactId`
- **Permission**: `contacts:manage`
- **Request Body**:
```json
{
  "notes": "Updated notes",
  "creditLimitMinor": 6000000
}
```
- **Response** (`200 OK`): Returns updated contact document.

---

## 5. Archive Contact

- **Method**: `DELETE` or `POST /businesses/:businessId/contacts/:contactId/archive`
- **Permission**: `contacts:manage`
- **Response** (`200 OK`): Returns contact with `status: 'archived'`. Financial records and balances are preserved.
