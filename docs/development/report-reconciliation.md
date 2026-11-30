# Financial Report Reconciliation Engine

**Product:** techyTally  
**Company:** Techy Fellow Limited  
**Module:** Phase 03 / Step 01 — Report Reconciliation Service  

---

## 1. Overview & Business Rationale

In SME fintech applications, data drift between operational modules (such as Cashbox, POS, Inventory, and Khata) and the authoritative General Ledger creates auditing nightmares. The `ReportReconciliationService` acts as an automated auditor that runs 7 mathematical checks across subsystems to verify that operational records perfectly reconcile with General Ledger control accounts as of any cutoff date.

---

## 2. The 7 Automated Reconciliation Checks

| # | Check Name | Control Account | Operational Subsystem | Assertion |
|:---|:---|:---|:---|:---|
| 1 | `TRIAL_BALANCE_EQUALITY` | GL Debits | GL Credits | \(\sum \text{Debits} = \sum \text{Credits}\) |
| 2 | `BALANCE_SHEET_EQUATION` | Total Assets | Liabilities + Equity | \(\text{Assets} = \text{Liabilities} + \text{Equity}\) |
| 3 | `CASHBOX_VS_GL_1000` | Account 1000 (Cash) | Cashbox Module Balance | \(\text{GL Cash} = \text{Cashbox Balance}\) |
| 4 | `ACCOUNTS_RECEIVABLE_VS_GL_1100` | Account 1100 (AR) | Customer Subledger (Khata) | \(\text{GL 1100} = \sum \text{Customer Balances}\) |
| 5 | `ACCOUNTS_PAYABLE_VS_GL_2000` | Account 2000 (AP) | Supplier Subledger (Khata) | \(\text{GL 2000} = \sum \text{Supplier Balances}\) |
| 6 | `INVENTORY_VALUATION_VS_GL_1200` | Account 1200 (Inventory) | Physical Stock Valuation | \(\text{GL 1200} = \sum (\text{Qty} \times \text{WAC})\) |
| 7 | `POS_REVENUE_VS_SALES_INVOICES` | Sales Invoices | POS Session Receipts | \(\text{POS Net Revenue} \subseteq \text{Sales Revenue}\) |

---

## 3. Discrepancy Detection & Output Structure

If any check detects an imbalance, `auditStatus` returns `DISCREPANCY_DETECTED`, and `differenceMinor` reports the exact variance in poisha.

```json
{
  "checkName": "ACCOUNTS_RECEIVABLE_VS_GL_1100",
  "description": "General Ledger Accounts Receivable (Account 1100) must equal Customer Subledger Balances",
  "sourceA": { "name": "General Ledger AR (1100)", "amountMinor": 50000 },
  "sourceB": { "name": "Customer Subledger Total", "amountMinor": 50000 },
  "differenceMinor": 0,
  "isMatched": true,
  "notes": "Reconciled exactly."
}
```

All 7 checks are executed in a single atomic read-only pass without creating database locks or mutations.
