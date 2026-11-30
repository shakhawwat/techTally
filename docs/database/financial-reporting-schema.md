# Financial Reporting & Analytics Schema Reference

**Product:** techyTally  
**Company:** Techy Fellow Limited  
**Module:** Financial Reporting Database Layer  

---

## 1. Schema Design Principles

1. **No Duplicate or Redundant Collections:** Reports do not introduce parallel tables or caching collections that drift out of sync. All metrics aggregate on-the-fly from the authoritative operational tables using compound indexes.
2. **MongoDB Replica Set Index Optimization:** Queries are supported by multi-key compound indexes covering `{ businessPublicId, status, transactionDate }` and sub-document line matches.
3. **Integer Money Representation:** Every financial balance is stored as a 64-bit safe integer minor unit (`poisha`), preventing IEEE-754 precision errors.

---

## 2. Primary Collections Utilized

### 2.1 `journal_entries`
The authoritative General Ledger append-only audit trail.

| Field Name | Type | Description |
|:---|:---|:---|
| `publicId` | String (`jrn_...`) | Unique journal entry public identifier |
| `businessPublicId` | String (`biz_...`) | Tenant isolation scope |
| `entryNumber` | Number | Sequential integer entry sequence per business |
| `transactionDate` | Date | Effective transaction timestamp |
| `sourceType` | String Enum | `SALE`, `PURCHASE`, `PAYMENT_RECEIVED`, `EXPENSE`, `OWNER_EQUITY`, `REVERSAL`, etc. |
| `sourceReference` | String | Source document reference (e.g. `INV-1001`, `RCPT-1002`) |
| `lines` | Array of Objects | Debit and Credit ledger distributions |
| `lines[].accountPublicId` | String (`acc_...`) | Reference to chart of accounts |
| `lines[].accountCode` | String | Standard code (`1000`, `1100`, `1200`, `2000`, `4000`, etc.) |
| `lines[].debitAmount` | Number (Poisha) | Minor unit debit amount (\(\ge 0\)) |
| `lines[].creditAmount` | Number (Poisha) | Minor unit credit amount (\(\ge 0\)) |
| `lines[].contactPublicId` | String (`cnt_...`) | Customer or Supplier linkage for subledger aging |
| `status` | String Enum | `'POSTED'` or `'REVERSED'` |

**Compound Indexes:**
- `{ businessPublicId: 1, transactionDate: 1, status: 1 }`
- `{ businessPublicId: 1, 'lines.accountCode': 1, status: 1, transactionDate: 1 }`
- `{ businessPublicId: 1, 'lines.contactPublicId': 1, status: 1 }`

---

### 2.2 `sales_invoices`
Authoritative sales records for customer invoicing and sales analytics.

| Field Name | Type | Description |
|:---|:---|:---|
| `publicId` | String (`sinv_...`) | Unique sales invoice identifier |
| `businessPublicId` | String (`biz_...`) | Tenant scope |
| `invoiceNumber` | String | Human-readable sequential invoice number |
| `customerPublicId` | String | Customer contact reference |
| `invoiceDate` | Date | Date of sale |
| `dueDate` | Date | Due date for aging analysis |
| `paymentType` | String Enum | `CASH`, `CREDIT`, `PARTIAL` |
| `totalMinor` | Number (Poisha) | Total gross invoice amount |
| `paidMinor` | Number (Poisha) | Amount collected |
| `outstandingMinor` | Number (Poisha) | Remaining customer debt for aging |
| `invoiceStatus` | String Enum | `DRAFT`, `ISSUED`, `PAID`, `CANCELLED` |

---

### 2.3 `purchase_invoices`
Authoritative supplier purchase bills for inventory and expense analytics.

| Field Name | Type | Description |
|:---|:---|:---|
| `publicId` | String (`pinv_...`) | Unique purchase bill identifier |
| `businessPublicId` | String (`biz_...`) | Tenant scope |
| `billNumber` | String | Sequential bill number |
| `supplierPublicId` | String | Supplier contact reference |
| `billDate` | Date | Date of purchase bill |
| `dueDate` | Date | Supplier payment due date |
| `paymentType` | String Enum | `CASH`, `CREDIT` |
| `totalMinor` | Number (Poisha) | Total gross bill amount |
| `outstandingMinor` | Number (Poisha) | Remaining supplier payable |
| `billStatus` | String Enum | `DRAFT`, `ISSUED`, `PAID`, `CANCELLED` |

---

### 2.4 `stock_items` & `products`
Physical inventory quantities, weighted average cost (WAC), and current valuation.

| Field Name | Type | Description |
|:---|:---|:---|
| `productPublicId` | String (`prod_...`) | Product catalog identifier |
| `businessPublicId` | String (`biz_...`) | Tenant scope |
| `currentQuantity` | Number | Quantity on hand |
| `averageCostMinor` | Number (Poisha) | Weighted average unit cost |
| `totalValueMinor` | Number (Poisha) | Stock item valuation (\(\text{currentQuantity} \times \text{averageCostMinor}\)) |
| `lowStockThreshold` | Number | Alert threshold for low inventory warnings |
