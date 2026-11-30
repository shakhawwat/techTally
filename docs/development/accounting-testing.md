# techyTally — Accounting Verification & Test Procedures

This document details the automated test specifications, scenario assertions, and procedures for validating the core double-entry accounting engine.

## 1. Test Command Execution

To run all automated accounting and financial unit and integration tests:

```bash
cd services/api
NODE_ENV=test npx tsx --test src/shared/__tests__/money.test.ts src/modules/accounting/__tests__/accounting.test.ts
```

To run the entire monorepo test suite:
```bash
npm test
```

---

## 2. Test Scenarios Matrix

| Scenario | Title | Key Assertion | Verification Method |
|---|---|---|---|
| **A** | Credit Sale | $\text{DR Accounts Receivable} = \text{CR Sales Revenue} = 100,000 \text{ poisha}$. Cash unchanged ($0$). | Multi-document transaction, balance aggregation |
| **B** | Customer Collection | $\text{DR Cash} = \text{CR AR} = 60,000 \text{ poisha}$. $\text{AR Net} = 40,000 \text{ poisha}$. Sales revenue not duplicated. | Balance query against multiple journals |
| **C** | Expense Payment | $\text{DR Operating Expense} = \text{CR Cash} = 20,000 \text{ poisha}$. Cash decreases from $60,000 \to 40,000$. | Normal balance formula verification |
| **D** | Owner Deposit | $\text{DR Cash} = \text{CR Owner Capital} = 200,000 \text{ poisha}$. Sales revenue unchanged. | Equity vs Revenue segregation |
| **E** | Journal Reversal | Reverses rent expense via compensating entry. Debits/credits inverted. Original marked `REVERSED`. Duplicate reversal rejected. | Bidirectional linkage, immutability check |
| **F** | Unbalanced Entry | Rejects $\text{DR } 50,000 \ne \text{CR } 40,000$. Database unaffected. | Throws `MoneyError` with `UNBALANCED_JOURNAL_ENTRY` |
| **G** | Idempotency & Concurrency | Concurrent posting with identical idempotency key produces exactly 1 journal entry. Modifying payload under same key throws `IDEMPOTENCY_CONFLICT`. | Promise.all concurrency test + MongoDB partial unique index |
| **H** | Cross-Tenant Reference | Attempt to reference Business B account from Business A rejected. Database unaffected. | Tenant account ownership validation check |
| **I** | Trial Balance | $\sum \text{Debits} = \sum \text{Credits}$ across all active accounts. Imbalances flagged as errors. | End-to-end trial balance aggregation |
