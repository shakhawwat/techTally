# techyTally — Digital Khata UI & User Experience Guide

**Product**: techyTally  
**Owner**: Techy Fellow Limited  
**Milestone**: Phase 01 / Step 03 — World-Class Digital Khata Mobile & Web Implementation  
**Brand Primary**: `#16C2FF`  
**Brand Tagline**: Simple Accounting. Smarter Business. (সহজ হিসাব। স্মার্ট ব্যবসা।)

---

## 1. Overview & Architecture Principles

The Digital Khata user interface in **techyTally** provides a Bengali-first, intuitive, and responsive bookkeeping experience across Flutter Mobile (`apps/mobile`) and React Web (`apps/web`). It connects directly to the authoritative backend double-entry accounting engine (`AccountingService.postJournal`) without any mocked or simulated financial data.

### 1.1 Core Financial Tenets
1. **Integer Minor Unit Representation (Poisha)**:
   - All monetary figures are passed and stored as integer minor units (poisha). 1 BDT = 100 poisha.
   - Zero floating-point rounding errors across forms, state, calculation, and network transfer.
2. **Authoritative Double-Entry Backend**:
   - Every credit sale, collection, credit purchase, supplier payment, and opening balance posts a balanced double-entry journal entry to the general ledger.
   - Receivables (1100 AR) and Payables (2000 AP) displayed on summaries derive from ledger truth.
3. **Dual-Role Non-Netting Rule**:
   - For contacts having dual roles (`contactType: 'BOTH'`), receivable due and payable due are strictly segregated and never netted in summary cards, transaction dialogs, or statements.
4. **Bilingual Presentation (Bengali & English)**:
   - All labels, transaction types, status pills, and currency representations seamlessly support Bengali numerals (০-৯) and English numerals (0-9) dynamically based on user locale.

---

## 2. Flutter Mobile Implementation (`apps/mobile`)

### 2.1 State & Network Architecture
- **Location**: `apps/mobile/lib/features/khata/`
- **Controller**: `KhataController` (`controllers/khata_controller.dart`)
  - Extends `ChangeNotifier`.
  - Manages summary data (`receivableTotalMinor`, `payableTotalMinor`, `netBalanceMinor`), contacts directory with search and type filters (`ALL`, `CUSTOMER`, `SUPPLIER`), active contact details, and transaction pagination.
  - Automatically handles idempotency keys (`Uuid().v4()`) for non-repudiation and replay defense.
  - Invalidate caches on tenant switching or business context change.
- **Formatting**: `MoneyFormatter` (`core/utils/money_formatter.dart`)
  - `formatMinor(int minor, {String locale = 'bn', bool showSymbol = true})`
  - Parses string inputs (`"150.50"` or `"১৫০.৫০"`) into safe integer poisha (`15050`).
- **Models**:
  - `ContactModel` (`models/contact_model.dart`): Strongly typed mapping for public ID, display name, normalized phone, type, due balances, and timestamps.
  - `KhataTransactionModel` (`models/khata_transaction_model.dart`): Maps khata transaction records, transaction type, entry nature (`DEBIT`/`CREDIT`), journal ID, and reversal status.

### 2.2 Screen Directory
The 10 core Khata workflows are implemented across dedicated screens:
1. **`KhataOverviewScreen`** (`screens/khata_overview_screen.dart`):
   - Summary cards for Total Receivable (মোট পাওনা) and Total Payable (মোট দেনা).
   - Quick action shortcuts for credit sales, collections, credit purchases, and payments.
   - Contact directory preview with live search and filter tabs.
2. **`ContactListScreen`** (`screens/contact_list_screen.dart`):
   - Full-page directory with tab filtering (`সকল`, `কাস্টমার`, `সাপ্লায়ার`).
   - Bengali/English search bar, swipe-to-action shortcuts, and balance badges.
3. **`ContactDetailsScreen`** (`screens/contact_details_screen.dart`):
   - Contact profile banner, phone action links, and dual-role balance breakdowns.
   - Transaction ledger list, status chips (`Active`, `Reversed`), and statement navigation.
4. **`AddEditContactScreen`** (`screens/add_edit_contact_screen.dart`):
   - Contact creation and editing with Bangladeshi phone validation (`017...`, `+8801...`).
   - Contact type selector (`CUSTOMER`, `SUPPLIER`, `BOTH`) and credit limit settings.
5. **`CreditSaleScreen`** (`screens/credit_sale_screen.dart`):
   - Customer credit sale entry form with invoice/voucher reference and optional notes.
6. **`CustomerPaymentScreen`** (`screens/customer_payment_screen.dart`):
   - Collection entry form with cash/bank payment method selector and max-due validation.
7. **`CreditPurchaseScreen`** (`screens/credit_purchase_screen.dart`):
   - Supplier credit purchase entry form with bill/receipt reference.
8. **`SupplierPaymentScreen`** (`screens/supplier_payment_screen.dart`):
   - Supplier disbursement form with cash/bank selector and max-payable validation.
9. **`OpeningBalanceScreen`** (`screens/opening_balance_screen.dart`):
   - Opening ledger balance configuration for legacy transition.
10. **`KhataStatementScreen`** (`screens/khata_statement_screen.dart`):
    - Full running-balance statement view with debit, credit, and running balance columns.

---

## 3. React Web Implementation (`apps/web`)

### 3.1 State & Service Architecture
- **Location**: `apps/web/src/features/khata/`
- **Service**: `khataService` (`services/khataService.ts`)
  - Thin API wrapper utilizing `apiClient` with proper multi-tenant headers (`x-business-id`).
  - Calls `/api/v1/businesses/:id/khata/summary`, `/contacts`, `/transactions`, `/reversal`.
- **Hook**: `useKhata` (`hooks/useKhata.ts`)
  - Encapsulates summary state, contact listing, pagination, filtering, search debounce, and mutation operations.
  - Dispatches automated toast notifications on successful actions or validation errors.
- **Utilities**: `money.ts` (`utils/money.ts`)
  - Bengali and English digit conversion, minor unit conversion, and currency formatting.

### 3.2 Component Directory
1. **`KhataOverviewView`** (`components/KhataOverviewView.tsx`):
   - Metric overview cards with `#16C2FF` accent styling.
   - Tab switching between Contact Directory and Transaction History.
   - Action toolbar to trigger modals.
2. **`ContactDirectoryView`** (`components/ContactDirectoryView.tsx`):
   - Searchable, filterable data table displaying name, phone, type, receivable due, payable due, and quick action menus.
3. **`ContactDetailView`** (`components/ContactDetailView.tsx`):
   - Contact ledger card, balance indicators, action buttons, and running transaction table.
4. **Modals**:
   - `AddContactModal.tsx`: Create new customer or supplier.
   - `CreditSaleModal.tsx`: Post credit sale against customer.
   - `CustomerCollectionModal.tsx`: Post payment collection from customer.
   - `CreditPurchaseModal.tsx`: Post credit purchase from supplier.
   - `SupplierPaymentModal.tsx`: Post disbursement to supplier.
   - `OpeningBalanceModal.tsx`: Establish opening debit or credit balance.
   - `ReverseTransactionModal.tsx`: Compensating reversal with audit reason requirement.

---

## 4. Bengali Localization & Numeral System

Both platforms utilize deep localization dictionaries with automatic digit translation:

| English Digit | Bengali Digit |
|---|---|
| `0` | `০` |
| `1` | `১` |
| `2` | `২` |
| `3` | `৩` |
| `4` | `৪` |
| `5` | `৫` |
| `6` | `৬` |
| `7` | `৭` |
| `8` | `৮` |
| `9` | `৯` |

Currency amounts are displayed with the Bengali Taka sign (`৳`) followed by localized digit strings formatted with standard South Asian numbering groupings (Lakh / Crore separators).
