# techyTally Inventory Database Schema Specification

**Milestone:** Phase 02 / Step 01  
**Target Engine:** MongoDB 7.0 Replica Set (`rs0`) with ACID Transactions  
**Collections:** `products`, `product_categories`, `stock_locations`, `stock_movements`, `stock_items`  

---

## 1. Collection: `products`

Stores master catalog items. Supports both English and Bengali names, unique SKUs per tenant, barcode lookups, unit definitions, pricing in integer poisha, and archiving.

```typescript
interface IProductDocument {
  publicId: string;             // prd_... (Unique, indexed)
  businessPublicId: string;     // biz_... (Tenant index)
  name: string;                 // e.g. "Miniket Rice"
  nameBn?: string | null;       // e.g. "মিনিকেট চাল"
  description?: string | null;  // Optional product description
  categoryPublicId?: string;    // cat_... (Optional reference to product_categories)
  brand?: string | null;        // Brand name
  sku: string;                  // Stock Keeping Unit (Uppercase, unique per business)
  barcode?: string | null;      // Scoped unique barcode per business
  productType: 'PHYSICAL' | 'SERVICE' | 'NON_STOCK';
  unit: string;                 // Canonical code (e.g. KILOGRAM, PIECE, LITER)
  purchasePriceMinor: number;   // Cost price in integer poisha
  sellingPriceMinor: number;    // Retail/wholesale price in integer poisha
  trackInventory: boolean;      // True if stock is tracked
  lowStockThreshold: number;    // Threshold triggering low stock alert
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  createdBy: string;            // userPublicId
  schemaVersion: number;        // 1
  createdAt: Date;
  updatedAt: Date;
}
```

### Indexes
1. `{ businessPublicId: 1, sku: 1 }` (Unique)
2. `{ businessPublicId: 1, barcode: 1 }` (Unique, partial filter: `{ barcode: { $type: "string" } }`)
3. `{ businessPublicId: 1, publicId: 1 }` (Unique)
4. `{ businessPublicId: 1, status: 1, categoryPublicId: 1 }`
5. `{ businessPublicId: 1, trackInventory: 1, status: 1 }`

---

## 2. Collection: `product_categories`

Hierarchical, business-specific categorization.

```typescript
interface IProductCategoryDocument {
  publicId: string;             // cat_... (Unique, indexed)
  businessPublicId: string;     // biz_...
  name: string;                 // e.g. "Grocery", "Electronics"
  description?: string | null;
  parentCategoryPublicId?: string | null; // Self-referencing hierarchy
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}
```

### Indexes
1. `{ businessPublicId: 1, name: 1 }` (Unique)
2. `{ businessPublicId: 1, publicId: 1 }` (Unique)

---

## 3. Collection: `stock_locations`

Defines physical storage points (shops, warehouses, branches). Default is `"MAIN"` ("Main Store").

```typescript
interface IStockLocationDocument {
  publicId: string;             // loc_...
  businessPublicId: string;
  name: string;                 // e.g. "Main Store"
  code: string;                 // e.g. "MAIN"
  isDefault: boolean;           // Default location for stock transactions
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}
```

### Indexes
1. `{ businessPublicId: 1, code: 1 }` (Unique)
2. `{ businessPublicId: 1, publicId: 1 }` (Unique)

---

## 4. Collection: `stock_movements`

Authoritative, append-only log of all inventory inflows and outflows.

```typescript
interface IStockMovementDocument {
  publicId: string;                     // smv_...
  businessPublicId: string;             // biz_...
  productPublicId: string;              // prd_...
  locationPublicId: string;             // loc_...
  movementType:
    | 'OPENING_STOCK'
    | 'STOCK_RECEIPT'
    | 'STOCK_ISSUE'
    | 'STOCK_ADJUSTMENT_IN'
    | 'STOCK_ADJUSTMENT_OUT'
    | 'REVERSAL';
  quantityIn: number;                   // Positive quantity added
  quantityOut: number;                  // Positive quantity deducted
  unit: string;                         // Canonical unit code
  unitCostMinor: number;                // Cost per unit in integer poisha
  totalCostMinor: number;               // Total valuation impact in integer poisha
  transactionDate: Date;                // Effective transaction timestamp
  sourceReference: string;              // e.g. "OPN-prd_123-loc_456", "ADJ-OUT-prd_123"
  idempotencyKey?: string | null;       // Idempotency token
  journalPublicId?: string | null;      // Linked general ledger journal entry (jrn_...)
  status: 'POSTED' | 'REVERSED';        // Movement status
  reversalOfMovementPublicId?: string;  // ID of original movement if this is a reversal
  reversedByMovementPublicId?: string;  // ID of compensating reversal movement
  reason?: string | null;               // e.g. "Physical count surplus", "10 kg damaged"
  notes?: string | null;                // User description
  createdBy: string;                    // userPublicId
  auditMetadata?: { ipAddress?: string; userAgent?: string };
  createdAt: Date;
  updatedAt: Date;
}
```

### Indexes
1. `{ businessPublicId: 1, publicId: 1 }` (Unique)
2. `{ businessPublicId: 1, productPublicId: 1, locationPublicId: 1 }`
3. `{ businessPublicId: 1, transactionDate: -1 }`
4. `{ businessPublicId: 1, sourceReference: 1 }`
5. `{ businessPublicId: 1, idempotencyKey: 1 }` (Sparse)

---

## 5. Collection: `stock_items`

Transactionally maintained, high-performance projection storing the current stock on hand, average unit cost, and aggregate inventory valuation.

```typescript
interface IStockItemDocument {
  businessPublicId: string;             // biz_...
  productPublicId: string;              // prd_...
  locationPublicId: string;             // loc_...
  currentQuantity: number;              // Exact quantity on hand
  unit: string;                         // Canonical unit code
  averageCostMinor: number;             // Weighted Average Cost in poisha
  totalValueMinor: number;              // Current total stock valuation in poisha
  openingQuantity: number;              // Initial opening stock quantity
  openingValueMinor: number;            // Initial opening stock valuation in poisha
  totalQuantityIn: number;              // Cumulative inward movements
  totalQuantityOut: number;             // Cumulative outward movements
  lastMovementDate?: Date | null;       // Timestamp of latest movement
  createdAt: Date;
  updatedAt: Date;
}
```

### Indexes
1. `{ businessPublicId: 1, productPublicId: 1, locationPublicId: 1 }` (Unique)
2. `{ businessPublicId: 1, currentQuantity: 1 }`
