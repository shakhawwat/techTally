# Cashbox UI & Daily Operational Experience Guide

## 1. Overview
The **Cashbox UI** provides an intuitive, Bengali-first interface across Flutter (Mobile) and React (Web) for daily cash management in `techyTally`. It integrates directly with the authoritative double-entry accounting engine without maintaining a disconnected ledger or using floating-point money arithmetic.

## 2. Web Architecture (`apps/web/src/features/cashbox/`)
- **Dashboard**: `CashboxDashboard.tsx`
  - Integrated directly into `DashboardPage.tsx` under the `'cashbox'` tab.
  - Displays 4 core summary cards: Current Cash (বর্তমান নগদ), Today's Cash In (আজকের জমা), Today's Cash Out (আজকের খরচ), and Today's Net Change (আজকের নিট পরিবর্তন).
  - Shows real-time Drawer Shift banner with shift status, opening counted cash, and one-click closing.
- **Quick Actions**:
  - `CashInModal.tsx`: Records cash sales / income with payer attribution and receipt number.
  - `CashOutModal.tsx`: Records petty cash expenses with category dropdown (8 standard pre-seeded categories).
  - `OwnerCapitalModal.tsx`: Records owner capital injections (মূলধন জমা) or drawings (ব্যক্তিগত উত্তোলন).
  - `CashTransferModal.tsx`: Handles internal bookkeeping transfers between Cash on Hand and Bank accounts.
  - `CashSessionModal.tsx`: Handles daily drawer shift opening count and daily closing reconciliation with live variance calculation.
- **Ledger Table**: `CashTransactionTable.tsx`
  - Unified view of all cash movements affecting Account `1000`, including Digital Khata customer collections and supplier payments.
  - Search, direction filtering (`ALL`, `INFLOW`, `OUTFLOW`), chronological running balances, and reversal modal with compensating journal creation.

## 3. Mobile Architecture (`apps/mobile/lib/features/cashbox/`)
- **Main View**: `CashboxOverviewScreen.dart`
  - Replaces placeholder tab at index `1` in `DashboardScreen.dart`.
  - Reactive `CashboxController` implementing `ChangeNotifier`.
  - `CashSummaryCard.dart`: 4 responsive KPI cards.
  - `CashTransactionTile.dart`: Detailed transaction tiles with running balances and reversal triggers.
  - `CashActionForms.dart`: Bottom-sheet forms for Cash In, Cash Out, and Shift Opening/Closing reconciliation.

## 4. Money Precision & Formatting
- All inputs are converted from decimal strings or user numbers to integer minor units (poisha) before API submission:
  $$\text{Amount Poisha} = \text{round}(\text{Amount BDT} \times 100)$$
- Running balances and amounts displayed are formatted to standard 2-decimal notation (`৳1,400.00`).
