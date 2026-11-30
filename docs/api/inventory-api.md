# techyTally Inventory REST API Reference

**Prefix:** `/api/v1`  
**Security:** Bearer JWT in `Authorization` header, Tenant Context via `:businessId` route parameter.

---

## 1. Product Catalog Endpoints

### `GET /businesses/:businessId/products`
Lists products with pagination, search, and category filtering.
- **Permission:** `inventory:read`
- **Query Parameters:**
  - `search` (string): Searches name, nameBn, SKU, barcode
  - `categoryId` (string): Filter by product category ID
  - `status` (`ACTIVE` | `INACTIVE` | `ARCHIVED`)
  - `page` (number, default: 1)
  - `limit` (number, default: 20, max: 100)
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "products": [
        {
          "id": "prd_...",
          "businessId": "biz_...",
          "name": "Miniket Rice",
          "nameBn": "মিনিকেট চাল",
          "sku": "RICE-001",
          "barcode": "8941234567890",
          "unit": "KILOGRAM",
          "purchasePriceMinor": 5000,
          "sellingPriceMinor": 6500,
          "trackInventory": true,
          "lowStockThreshold": 10,
          "status": "ACTIVE",
          "currentStockQuantity": 90,
          "stockValuationMinor": 450000
        }
      ],
      "total": 1,
      "page": 1,
      "limit": 20
    }
  }
  ```

### `POST /businesses/:businessId/products`
Creates a new catalog item.
- **Permission:** `inventory:manage`
- **Request Body:**
  ```json
  {
    "name": "Miniket Rice",
    "nameBn": "মিনিকেট চাল",
    "sku": "RICE-001",
    "barcode": "8941234567890",
    "unit": "KILOGRAM",
    "purchasePriceMinor": 5000,
    "sellingPriceMinor": 6500,
    "trackInventory": true,
    "lowStockThreshold": 10
  }
  ```
- **Response `201 Created`**

### `GET /businesses/:businessId/products/:productId`
Fetches single product details with current stock and valuation.
- **Permission:** `inventory:read`
- **Response `200 OK`**

### `PATCH /businesses/:businessId/products/:productId`
Updates product pricing, name, barcode, threshold, or status.
- **Permission:** `inventory:manage`
- **Response `200 OK`**

### `POST /businesses/:businessId/products/:productId/archive`
Safely archives a product without deleting historical records.
- **Permission:** `inventory:manage`
- **Response `200 OK`**

### `DELETE /businesses/:businessId/products/:productId`
Deletes a product **only** if it has zero historical stock or accounting movements.
- **Permission:** `inventory:manage`
- **Response `200 OK` or `500/400 Error`**

---

## 2. Product Categories

### `GET /businesses/:businessId/product-categories`
Lists categories. Automatically provisions defaults (Grocery, Electronics, etc.) if empty.
- **Permission:** `inventory:read`
- **Response `200 OK`**

### `POST /businesses/:businessId/product-categories`
Creates a custom business category.
- **Permission:** `inventory:manage`
- **Request Body:**
  ```json
  {
    "name": "Dairy & Sweets",
    "description": "Fresh milk and local sweets"
  }
  ```
- **Response `201 Created`**

---

## 3. Stock Operations & Movements

### `POST /businesses/:businessId/inventory/opening-stock`
Initializes opening stock with real double-entry journal (DR `1200` Inventory, CR `3900` Equity).
- **Permission:** `inventory:adjust`
- **Headers:** `Idempotency-Key` (optional string)
- **Request Body:**
  ```json
  {
    "productPublicId": "prd_...",
    "locationPublicId": "loc_...",
    "quantity": 100,
    "unit": "KG",
    "unitCostMinor": 5000,
    "description": "Opening stock entry"
  }
  ```
- **Response `201 Created`**

### `POST /businesses/:businessId/inventory/adjustments`
Records physical count adjustments or damaged/lost stock.
- **Permission:** `inventory:adjust`
- **Headers:** `Idempotency-Key` (optional string)
- **Request Body (OUT - Damaged/Lost):**
  ```json
  {
    "productPublicId": "prd_...",
    "movementType": "STOCK_ADJUSTMENT_OUT",
    "quantity": 10,
    "unit": "KG",
    "reason": "10 kg damaged due to moisture"
  }
  ```
  *Journal Posted: DR Operating Expenses (`6000`), CR Inventory Asset (`1200`).*
- **Response `201 Created`**

### `POST /businesses/:businessId/inventory/movements/:movementId/reverse`
Executes an immutable compensating reversal of a posted stock adjustment.
- **Permission:** `inventory:adjust`
- **Headers:** `Idempotency-Key` (optional string)
- **Request Body:**
  ```json
  {
    "reversalReason": "Physical count mistake discovered on review"
  }
  ```
- **Response `200 OK`**

---

## 4. Reports & Summary Endpoints

### `GET /businesses/:businessId/inventory/summary`
Returns top-level inventory KPIs, total valuation, and general ledger reconciliation status.
- **Permission:** `inventory:read`
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "totalProducts": 15,
      "activeProducts": 14,
      "lowStockCount": 2,
      "outOfStockCount": 0,
      "totalStockValueMinor": 450000,
      "ledgerInventoryAssetMinor": 450000,
      "isReconciled": true
    }
  }
  ```

### `GET /businesses/:businessId/inventory/stock`
Lists stock items across locations with running quantities and average costs.
- **Permission:** `inventory:read`
- **Response `200 OK`**

### `GET /businesses/:businessId/inventory/low-stock`
Returns products at or below their defined `lowStockThreshold`.
- **Permission:** `inventory:read`
- **Response `200 OK`**

### `GET /businesses/:businessId/inventory/valuation`
Detailed valuation breakdown per product.
- **Permission:** `inventory:valuation`
- **Response `200 OK`**

### `GET /businesses/:businessId/inventory/movements`
Chronological transaction ledger of all stock movements.
- **Permission:** `inventory:read`
- **Response `200 OK`**
