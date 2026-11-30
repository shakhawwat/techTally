# techyTally API Specification — Authentication & Business Identity

Version: `0.1.0`  
Base URL: `/api/v1`

---

## 1. Authentication Endpoints

### 1.1 Register User
- **Method**: `POST`
- **Path**: `/api/v1/auth/register`
- **Auth**: None (Public)
- **Rate Limit**: 20 requests / minute
- **Description**: Registers a new user account with Argon2id password hashing and issues initial access and refresh tokens.

#### Request Body
```json
{
  "fullName": "Rahim Ahmed",
  "email": "rahim@example.com",
  "password": "SecurePassword123!",
  "preferredLanguage": "bn"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "usr_lwt45m2_8f293b0a7c41498b",
      "fullName": "Rahim Ahmed",
      "email": "rahim@example.com",
      "preferredLanguage": "bn",
      "status": "active",
      "emailVerified": false,
      "createdAt": "2026-11-07T13:13:12.000Z",
      "updatedAt": "2026-11-07T13:13:12.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "refreshToken": "rt_ses_lwt45m2_8f293b..._948a3f..."
  },
  "meta": {
    "requestId": "4c94fa10-2c70-4912-9c36-8a7e44795e1e",
    "timestamp": "2026-11-07T13:13:12.000Z"
  }
}
```
*Note: An HttpOnly `techytally_rt` cookie is also set on web clients.*

#### Error Responses
- `400 Bad Request` (`VALIDATION_ERROR`): Invalid email format or weak password (must contain at least 8 chars, 1 letter, and 1 number/symbol).
- `409 Conflict` (`EMAIL_ALREADY_EXISTS`): An account with this email address already exists.
- `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Rate limit exceeded.

---

### 1.2 Login
- **Method**: `POST`
- **Path**: `/api/v1/auth/login`
- **Auth**: None (Public)
- **Rate Limit**: 20 requests / minute
- **Description**: Verifies email and password, creates an active session, and returns access and refresh credentials.

#### Request Body
```json
{
  "email": "rahim@example.com",
  "password": "SecurePassword123!"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "usr_lwt45m2_8f293b0a7c41498b",
      "fullName": "Rahim Ahmed",
      "email": "rahim@example.com",
      "preferredLanguage": "bn",
      "status": "active",
      "emailVerified": false,
      "createdAt": "2026-11-07T13:13:12.000Z",
      "updatedAt": "2026-11-07T13:13:12.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "refreshToken": "rt_ses_lwt45m2_8f293b..._948a3f..."
  },
  "meta": {
    "requestId": "9a12c85b-e448-4cb9-95a2-921d74659f81",
    "timestamp": "2026-11-07T13:13:13.000Z"
  }
}
```

#### Error Responses
- `401 Unauthorized` (`INVALID_CREDENTIALS`): Generic error emitted for both non-existent users and password mismatches to prevent account enumeration.
- `403 Forbidden` (`ACCOUNT_SUSPENDED`): The account is suspended.

---

### 1.3 Refresh Token Rotation
- **Method**: `POST`
- **Path**: `/api/v1/auth/refresh`
- **Auth**: Refresh Token (via Cookie `techytally_rt` or body `{ "refreshToken": "..." }`)
- **Description**: Rotates refresh credentials atomically within a MongoDB transaction. If a previously rotated token is re-presented, **Token Reuse Detection** is triggered, invalidating all sessions in that family.

#### Response `200 OK`
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "refreshToken": "rt_ses_next45m2_8f293b..._c92b1a..."
  },
  "meta": {
    "requestId": "...",
    "timestamp": "..."
  }
}
```

#### Error Responses
- `401 Unauthorized` (`TOKEN_REUSE_DETECTED`): Token reuse detected. All sessions in this token chain revoked.
- `401 Unauthorized` (`INVALID_SESSION`): Session expired or invalid.

---

### 1.4 Logout
- **Method**: `POST`
- **Path**: `/api/v1/auth/logout`
- **Auth**: Best-effort (Bearer token or Refresh token)
- **Description**: Marks the specific active refresh session as revoked and clears cookies.

#### Response `200 OK`
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully."
  },
  "meta": { "requestId": "...", "timestamp": "..." }
}
```

---

### 1.5 Logout All Devices
- **Method**: `POST`
- **Path**: `/api/v1/auth/logout-all`
- **Auth**: Required (`Bearer <accessToken>`)
- **Description**: Revokes all active sessions across all devices for the authenticated user.

#### Response `200 OK`
```json
{
  "success": true,
  "data": {
    "message": "All active sessions have been revoked successfully."
  },
  "meta": { "requestId": "...", "timestamp": "..." }
}
```

---

### 1.6 Current User Profile
- **Method**: `GET`
- **Path**: `/api/v1/me`
- **Auth**: Required (`Bearer <accessToken>`)
- **Description**: Returns the public profile of the authenticated user.

#### Response `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "usr_lwt45m2_8f293b0a7c41498b",
    "fullName": "Rahim Ahmed",
    "email": "rahim@example.com",
    "preferredLanguage": "bn",
    "status": "active",
    "emailVerified": false,
    "createdAt": "2026-11-07T13:13:12.000Z",
    "updatedAt": "2026-11-07T13:13:12.000Z"
  },
  "meta": { "requestId": "...", "timestamp": "..." }
}
```

---

## 2. Business Management & Tenant Endpoints

### 2.1 Create Business
- **Method**: `POST`
- **Path**: `/api/v1/businesses`
- **Auth**: Required (`Bearer <accessToken>`)
- **Description**: Atomically creates a new business and assigns the authenticated user as `OWNER` within an ACID transaction.

#### Request Body
```json
{
  "name": "Dhaka General Store",
  "businessType": "Retail Grocery",
  "category": "FMCG",
  "currency": "BDT",
  "timezone": "Asia/Dhaka",
  "preferredLanguage": "bn"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "data": {
    "business": {
      "id": "biz_mw6fbxye_a610ce92f582fafe",
      "name": "Dhaka General Store",
      "businessType": "Retail Grocery",
      "category": "FMCG",
      "ownerUserId": "usr_lwt45m2_8f293b0a7c41498b",
      "currency": "BDT",
      "timezone": "Asia/Dhaka",
      "preferredLanguage": "bn",
      "status": "active",
      "createdAt": "2026-11-07T13:13:12.000Z",
      "updatedAt": "2026-11-07T13:13:12.000Z"
    },
    "membership": {
      "businessId": "biz_mw6fbxye_a610ce92f582fafe",
      "userId": "usr_lwt45m2_8f293b0a7c41498b",
      "role": "OWNER",
      "status": "active",
      "permissions": [
        "business:view",
        "business:manage",
        "members:view",
        "members:manage",
        "ledger:read",
        "ledger:write",
        "reports:view"
      ],
      "joinedAt": "2026-11-07T13:13:12.000Z"
    }
  },
  "meta": { "requestId": "...", "timestamp": "..." }
}
```

---

### 2.2 List User Businesses
- **Method**: `GET`
- **Path**: `/api/v1/businesses`
- **Auth**: Required (`Bearer <accessToken>`)
- **Description**: Lists all active businesses where the authenticated user is an active member.

#### Response `200 OK`
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "biz_mw6fbxye_a610ce92f582fafe",
        "name": "Dhaka General Store",
        "businessType": "Retail Grocery",
        "ownerUserId": "usr_lwt45m2_8f293b0a7c41498b",
        "currency": "BDT",
        "status": "active"
      }
    ],
    "total": 1
  },
  "meta": { "requestId": "...", "timestamp": "..." }
}
```

---

### 2.3 Get Business Details
- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId`
- **Auth**: Required (`Bearer <accessToken>`)
- **Permission**: `business:view` (Active membership required)
- **Description**: Retrieves details of the specified business. Enforces tenant boundary.

#### Error Responses
- `401 Unauthorized` (`UNAUTHORIZED`): Missing or invalid access token.
- `403 Forbidden` (`TENANT_ACCESS_DENIED`): Caller is not an active member of this business.
- `403 Forbidden` (`MEMBERSHIP_SUSPENDED`): Caller membership is suspended.

---

### 2.4 Update Business Details
- **Method**: `PATCH`
- **Path**: `/api/v1/businesses/:businessId`
- **Auth**: Required (`Bearer <accessToken>`)
- **Permission**: `business:manage` (Requires `OWNER` or `MANAGER` role)
- **Description**: Updates permitted fields (`name`, `category`, `phone`, `address`, `preferredLanguage`). Protected fields (`ownerUserId`, `status`, `publicId`, `_id`) are immutable through this endpoint.

---

### 2.5 Get Current User Business Membership & Permissions
- **Method**: `GET`
- **Path**: `/api/v1/businesses/:businessId/members/me`
- **Auth**: Required (`Bearer <accessToken>`)
- **Permission**: `business:view`
- **Description**: Returns current user's role and granted permissions in the given business context. Used by frontends (React / Flutter) to conditionally render action controls and tabs.
