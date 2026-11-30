# Cashbox Database Schema & Collections

## 1. `cash_sessions` Collection
Stores cash drawer daily shifts and physical cash reconciliation records.

### Schema Fields
| Field | Type | Description |
| :--- | :--- | :--- |
| `publicId` | String (unique) | Public identifier with prefix `cses_` |
| `businessPublicId` | String | Multi-tenant tenant identifier `biz_` |
| `sessionNumber` | Number | Monotonically increasing session counter per business |
| `cashAccountPublicId` | String | Public ID of Account `1000` |
| `status` | Enum | `OPEN`, `CLOSED`, `RECONCILIATION_REQUIRED` |
| `openedAt` | Date | Session open timestamp |
| `openedByUserPublicId` | String | User public ID of cashier/owner |
| `openingCountedPoisha` | Number (int) | Physical cash counted at opening (poisha) |
| `openingLedgerPoisha` | Number (int) | General Ledger cash balance at opening (poisha) |
| `openingVariancePoisha` | Number (int) | `openingCountedPoisha - openingLedgerPoisha` |
| `openingNotes` | String | Optional opening remarks |
| `closedAt` | Date | Session close timestamp |
| `closedByUserPublicId` | String | User public ID who performed closing |
| `closingCountedPoisha` | Number (int) | Physical cash counted at closing |
| `closingLedgerPoisha` | Number (int) | General Ledger cash balance at closing |
| `closingVariancePoisha` | Number (int) | `closingCountedPoisha - closingLedgerPoisha` |
| `closingNotes` | String | Optional closing remarks |
| `reconciliationNotes` | String | Discrepancy explanation or notes |
| `businessTimezone` | String | Default `Asia/Dhaka` |

### Indexes
- `{ businessPublicId: 1, sessionNumber: -1 }`
- `{ businessPublicId: 1, status: 1 }` with partial filter `{ status: 'OPEN' }` (unique constraint)
- `{ businessPublicId: 1, openedAt: -1 }`

---

## 2. `expense_categories` Collection
Stores business-specific and pre-seeded default petty cash expense categories.

### System Default Categories (8 Pre-seeded)
1. `RENT` — দোকান / অফিস ভাড়া (Office & Shop Rent)
2. `UTILITIES` — বিদ্যুৎ, গ্যাস ও পানি বিল (Electricity & Water)
3. `SALARY` — কর্মচারী বেতন ও ভাতা (Staff Salaries)
4. `TRANSPORT` — যাতায়াত ও পরিবহন (Transportation & Freight)
5. `SNACKS` — নাস্তা ও আপ্যায়ন (Entertainment & Refreshments)
6. `SUPPLIES` — স্টেশনারি ও প্যাকিং (Packaging & Supplies)
7. `MAINTENANCE` — মেরামত ও রক্ষণাবেক্ষণ (Repairs & Maintenance)
8. `OTHER` — অন্যান্য দৈনন্দিন খরচ (Miscellaneous Petty Cash)

---

## 3. `cash_vouchers` Collection
Links operational cash transactions with the General Ledger journal entries.

### Schema Fields
| Field | Type | Description |
| :--- | :--- | :--- |
| `publicId` | String (unique) | Public identifier with prefix `csh_` |
| `businessPublicId` | String | Multi-tenant tenant identifier `biz_` |
| `sessionPublicId` | String | Linked session `cses_` (if active) |
| `journalEntryPublicId` | String | Linked double-entry journal `jrn_` |
| `type` | Enum | `INCOME`, `EXPENSE`, `CAPITAL_DEPOSIT`, `CAPITAL_WITHDRAWAL`, `TRANSFER_IN`, `TRANSFER_OUT` |
| `amountPoisha` | Number (int) | Exact minor unit integer amount |
| `cashAccountPublicId` | String | Cash account ID (`1000`) |
| `contraAccountPublicId` | String | Contra account ID (4000, 6000, 3000, 3100, 1010) |
| `expenseCategoryCode` | String | Optional category code |
| `description` | String | Transaction memo / description |
| `receiptNumber` | String | Optional receipt or voucher number |
| `payeeOrPayerName` | String | Payee or payer party name |
| `isReversed` | Boolean | Whether transaction was compensated by reversal |
| `reversalReason` | String | Reason for reversal |
| `reversalJournalPublicId` | String | Compensating journal `jrn_` |
| `idempotencyKey` | String | Idempotency guard |
