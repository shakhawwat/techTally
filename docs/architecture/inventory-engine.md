# techyTally Inventory & Stock Accounting Engine Architecture

**Product:** techyTally  
**Company:** Techy Fellow Limited  
**Milestone:** Phase 02 / Step 01  
**Author:** Principal Financial Software Architect & Systems QA Lead  

---

## 1. Architectural Overview

The **techyTally Inventory & Stock Accounting Engine** is designed to provide an authoritative, tamper-evident stock tracking system seamlessly integrated with the existing double-entry general ledger. It prevents common accounting defects such as phantom inventory values, unbacked stock balance edits, negative quantities, floating-point drift, and cross-tenant leakage.

```
                           +---------------------------+
                           |   Inventory REST APIs     |
                           | (/api/v1/businesses/... ) |
                           +-------------+-------------+
                                         |
                                         v
                           +---------------------------+
                           |     InventoryService      |
                           +------+-------------+------+
                                  |             |
        +-------------------------+             +-------------------------+
        |                                                                 |
        v                                                                 v
+---------------+                                                 +---------------+
| StockMovement | (Audit log of all physical stock flows)         |  Accounting   | (General Ledger)
| - OPENING     |                                                 |  Service      | - DR 1200 Inventory
| - ADJ_IN      |                                                 | .postJournal()| - CR 3900 Equity
| - ADJ_OUT     |                                                 |               | - DR 6000 Expense
| - REVERSAL    |                                                 +---------------+
+-------+-------+
        |
        v
+---------------+
|  StockItem    | (Authoritative Projection per Location)
| - currentQty  |
| - totalValue  |
| - averageCost |
+---------------+
```

---

## 2. Core Invariants & Financial Ground Truth

1. **General Ledger Single Source of Truth**:
   - The financial balance sheet valuation of inventory is represented by canonical General Ledger Account `1200` (`Inventory Asset`, normal balance `DEBIT`).
   - Every financially impactful stock movement (`OPENING_STOCK`, `STOCK_ADJUSTMENT_IN`, `STOCK_ADJUSTMENT_OUT`, `REVERSAL`) generates an authoritative journal entry posted via `AccountingService.postJournal()`.
   - The aggregate valuation from `StockItem` projections matches the net debit balance of Account `1200`.

2. **No Unbacked Stock Balance Modifications**:
   - Client applications cannot supply or overwrite stock quantities or valuations directly.
   - All physical changes originate as immutable `StockMovement` records within MongoDB transactions.

3. **Weighted Average Cost (WAC) Proportional Valuation**:
   - Inventory is valued using Weighted Average Cost with integer minor-unit arithmetic (poisha):
     $$\text{Deduction Minor} = \lfloor (\text{quantityDeducted} \times \text{currentTotalValueMinor}) / \text{currentQuantity} \rfloor$$
   - Full liquidation clears the entire remaining value to eliminate rounding remnants.

4. **Negative Stock Prohibition**:
   - Outward stock movements fail atomically if the requested quantity exceeds available stock on hand.

5. **Tamper-Evident Compensating Reversals**:
   - Posted movements cannot be edited or deleted. Corrections are executed by recording compensating movements of type `REVERSAL`, alongside compensating reversal journal entries posted via `AccountingService.reverseJournal()`.

---

## 3. Unit of Measurement & Exact Conversion Strategy

- Standard units belong to explicit physical families (`MASS`, `VOLUME`, `LENGTH`, `COUNT`).
- Incompatible conversions (e.g., kilograms to liters, or pieces to meters) are blocked.
- Standard metric multipliers:
  - 1 Kilogram = 1,000 Grams
  - 1 Liter = 1,000 Milliliters
  - 1 Meter = 1,000 Millimeters
- Package units (`BOX`, `PACKET`) require an explicit configured conversion factor (e.g. 12 pieces per box). Conversion attempts without configured factors are rejected.
- Quantities are strictly validated to a maximum of 3 decimal places (milli-unit precision: `0.001 kg = 1 g`).

---

## 4. Multi-Tenant Isolation & Role-Based Access Control

- Every database query and index filters strictly by `businessPublicId`.
- Cross-tenant queries return `404 Not Found` or `403 Forbidden`.
- Granular permissions:
  - `inventory:read` (Assigned to: OWNER, MANAGER, ACCOUNTANT, CASHIER, VIEWER)
  - `inventory:manage` (Assigned to: OWNER, MANAGER)
  - `inventory:adjust` (Assigned to: OWNER, MANAGER)
  - `inventory:valuation` (Assigned to: OWNER, MANAGER, ACCOUNTANT)
- Cashiers can view product catalogs and check current stock levels, but cannot post opening stock, perform stock adjustments, or view financial valuation breakdowns.
