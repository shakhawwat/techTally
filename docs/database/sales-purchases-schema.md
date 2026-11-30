# Sales, Purchases & Invoice Database Schema

## 1. Overview
The Sales, Purchases, and Invoices persistence model in MongoDB rs0 contains three core collections and references shared models across contacts, inventory, accounting, and cashbox:
1. `sales_invoices` (`SalesInvoiceModel`)
2. `purchase_invoices` (`PurchaseInvoiceModel`)
3. `invoice_sequences` (`InvoiceSequenceModel`)

---

## 2. Document Schemas & Field Definitions

### A. Sales Invoice Collection (`sales_invoices`)
- **Collection Name**: `sales_invoices`
- **Model**: `SalesInvoiceModel` (`ISalesInvoiceDocument`)

| Field | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `publicId` | String | Yes | `sinv_...` | Unique public identifier |
| `businessPublicId` | String | Yes | - | Scoped business ID |
| `invoiceNumber` | String | Yes | - | Unique sequential number (e.g. `SALE-2026-000001`) |
| `customerPublicId` | String | No | `null` | Customer contact ID (mandatory for CREDIT sales) |
| `customerName` | String | No | `null` | Customer display name |
| `invoiceDate` | Date | Yes | `Date.now()` | Date of sale |
| `dueDate` | Date | Yes | - | Payment due date |
| `currency` | String | Yes | `BDT` | ISO currency code |
| `paymentType` | String | Yes | - | `CASH` or `CREDIT` |
| `lineItems` | Array | Yes | - | Subdocuments (product, qty, unit, unitPriceMinor, lineTotalMinor) |
| `subtotalMinor` | Number | Yes | 0 | Sum of line totals before discounts/taxes (poisha) |
| `discountMinor` | Number | Yes | 0 | Invoice-level discount (poisha) |
| `taxMinor` | Number | Yes | 0 | Invoice-level tax (poisha) |
| `totalMinor` | Number | Yes | - | Net payable invoice amount (poisha) |
| `paidMinor` | Number | Yes | 0 | Cumulative payments settled against invoice |
| `outstandingMinor` | Number | Yes | - | Remaining balance owed |
| `invoiceStatus` | String | Yes | `DRAFT` | `DRAFT`, `ISSUED`, `VOID`, `CANCELLED` |
| `paymentStatus` | String | Yes | `UNPAID` | `UNPAID`, `PARTIALLY_PAID`, `PAID` |
| `journalPublicId` | String | No | `null` | Primary revenue journal public ID |
| `cogsJournalPublicId` | String | No | `null` | COGS / inventory reduction journal public ID |
| `inventoryMovementReferences` | Array<String> | Yes | `[]` | Stock movement public IDs created on issue |
| `khataTransactionPublicId` | String | No | `null` | Subledger entry for credit sales |
| `cashTransactionPublicId` | String | No | `null` | Cashbox voucher public ID for cash sales |
| `idempotencyKey` | String | No | `null` | Client-provided deduplication key |
| `createdBy` | String | Yes | - | User public ID who created the record |
| `issuedBy` | String | No | `null` | User public ID who issued the invoice |

### Compound Indexes
- `{ businessPublicId: 1, invoiceNumber: 1 }` (Unique)
- `{ businessPublicId: 1, publicId: 1 }` (Unique)
- `{ businessPublicId: 1, invoiceStatus: 1, dueDate: 1 }`
- `{ businessPublicId: 1, customerPublicId: 1, invoiceDate: -1 }`
- `{ businessPublicId: 1, idempotencyKey: 1 }` (Sparse, unique)

---

### B. Purchase Invoice Collection (`purchase_invoices`)
- **Collection Name**: `purchase_invoices`
- **Model**: `PurchaseInvoiceModel` (`IPurchaseInvoiceDocument`)

| Field | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `publicId` | String | Yes | `pinv_...` | Unique public identifier |
| `businessPublicId` | String | Yes | - | Scoped business ID |
| `invoiceNumber` | String | Yes | - | Unique sequential number (e.g. `PUR-2026-000001`) |
| `supplierPublicId` | String | No | `null` | Supplier contact ID (mandatory for CREDIT purchases) |
| `supplierName` | String | No | `null` | Supplier display name |
| `supplierInvoiceReference` | String | No | `null` | External supplier bill / challan number |
| `purchaseDate` | Date | Yes | `Date.now()` | Date of purchase |
| `dueDate` | Date | Yes | - | Payment due date |
| `currency` | String | Yes | `BDT` | ISO currency code |
| `paymentType` | String | Yes | - | `CASH` or `CREDIT` |
| `lineItems` | Array | Yes | - | Line item details (product, qty, unit, unitPriceMinor) |
| `subtotalMinor` | Number | Yes | 0 | Pre-discount subtotal |
| `discountMinor` | Number | Yes | 0 | Purchase discount |
| `taxMinor` | Number | Yes | 0 | Purchase tax |
| `totalMinor` | Number | Yes | - | Total payable amount |
| `paidMinor` | Number | Yes | 0 | Paid amount |
| `outstandingMinor` | Number | Yes | - | Remaining payable balance |
| `invoiceStatus` | String | Yes | `DRAFT` | `DRAFT`, `ISSUED`, `VOID`, `CANCELLED` |
| `paymentStatus` | String | Yes | `UNPAID` | `UNPAID`, `PARTIALLY_PAID`, `PAID` |
| `journalPublicId` | String | No | `null` | Primary purchase journal entry ID |
| `inventoryMovementReferences` | Array<String> | Yes | `[]` | Stock movement public IDs created on receipt |
| `khataTransactionPublicId` | String | No | `null` | Subledger entry for credit purchases |
| `cashTransactionPublicId` | String | No | `null` | Cashbox voucher public ID for cash purchases |

### Compound Indexes
- `{ businessPublicId: 1, invoiceNumber: 1 }` (Unique)
- `{ businessPublicId: 1, publicId: 1 }` (Unique)
- `{ businessPublicId: 1, invoiceStatus: 1, dueDate: 1 }`
- `{ businessPublicId: 1, supplierPublicId: 1, purchaseDate: -1 }`
- `{ businessPublicId: 1, idempotencyKey: 1 }` (Sparse, unique)

---

### C. Invoice Sequence Collection (`invoice_sequences`)
- **Collection Name**: `invoice_sequences`
- **Model**: `InvoiceSequenceModel` (`IInvoiceSequenceDocument`)

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `businessPublicId` | String | Yes | Scoped business ID |
| `sequenceType` | String | Yes | `SALE` or `PURCHASE` |
| `year` | Number | Yes | Calendar year (e.g. `2026`) |
| `currentSequence` | Number | Yes | Atomic incrementing integer (starts at 1) |

### Compound Index
- `{ businessPublicId: 1, sequenceType: 1, year: 1 }` (Unique)
