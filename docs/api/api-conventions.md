# techyTally — API Conventions & Standards

## 1. Protocol & Versioning

All endpoints are exposed over HTTPS with strict semantic versioning in the URI path:

`https://api.techytally.com/api/v1/{module}/{resource}`

---

## 2. Request Identification & Tracing

Every request must be traceable throughout all tiers:
- Clients MAY send an `X-Request-Id` header (UUIDv4).
- If omitted, the `requestIdMiddleware` generates one.
- The backend ALWAYS echoes `X-Request-Id` in the response headers and in the response envelope's `meta.requestId`.

---

## 3. Standard Response Envelope

All API responses follow the uniform `ApiResponse<T>` contract:

### 3.1 Successful Response Format (HTTP 200 / 201)
```json
{
  "success": true,
  "data": {
    "id": "6639b56f1a8e1b0012f0a123",
    "name": "Al-Madina Store",
    "currency": "BDT"
  },
  "meta": {
    "requestId": "d8205ef5-ff5d-4f81-80a9-322ec4bf5d31",
    "timestamp": "2026-11-06T18:00:00.000Z"
  }
}
```

### 3.2 Error Response Format (HTTP 4xx / 5xx)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "The provided payload failed schema validation.",
    "details": [
      {
        "field": "phone",
        "message": "Invalid phone number format for Bangladesh."
      }
    ]
  },
  "meta": {
    "requestId": "d8205ef5-ff5d-4f81-80a9-322ec4bf5d31",
    "timestamp": "2026-11-06T18:00:00.000Z"
  }
}
```

---

## 4. Tenant Context & Authentication

- **Bearer Token**: Authenticated requests require `Authorization: Bearer <JWT>`.
- **Tenant Context**: When a user operates on behalf of a specific business, the client provides:
  `X-Business-Id: <businessId>`
- **Authorization Guard**: The backend verifies that the token's `userId` has active membership in `<businessId>` before delegating to controller logic.

---

## 5. Pagination & Query Parameters

List endpoints support standard pagination query parameters:

| Parameter | Type | Default | Constraint |
|---|---|---|---|
| `page` | integer | 1 | Min: 1 |
| `limit` | integer | 20 | Min: 1, Max: 100 |
| `sortBy` | string | `createdAt` | Allowed fields specified per endpoint |
| `sortOrder` | string | `desc` | `asc` or `desc` |
| `search` | string | optional | Text search keyword |

Paginated responses embed pagination metadata under `meta.pagination`:
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "requestId": "d8205ef5-ff5d-4f81-80a9-322ec4bf5d31",
    "timestamp": "2026-11-06T18:00:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalRecords": 85,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

---

## 6. HTTP Status Code Conventions

- `200 OK`: Request succeeded with returned body.
- `201 Created`: Resource successfully created.
- `204 No Content`: Request succeeded with empty response body.
- `400 Bad Request`: Malformed syntax or schema validation failure.
- `401 Unauthorized`: Authentication token missing, invalid, or expired.
- `403 Forbidden`: Authenticated user lacks permission for tenant or action.
- `404 Not Found`: Target resource or endpoint does not exist.
- `409 Conflict`: Duplicate entry or unresolvable optimistic lock.
- `422 Unprocessable Entity`: Business logic invariant failed (e.g. unbalancing ledger entry).
- `429 Too Many Requests`: Rate limit exceeded.
- `500 Internal Server Error`: Unhandled server exception.
