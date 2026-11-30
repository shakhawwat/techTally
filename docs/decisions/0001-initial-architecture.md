# ADR 0001: Initial System Architecture & Foundation Standards

## Status
Accepted

## Date
2026-11-06

## Context
Techy Fellow Limited is building **techyTally**, a digital business accounting and operations management platform for small businesses, shop owners, and merchants. The platform requires high financial precision, reliable offline capabilities for retail merchants, multi-tenant isolation, and modular maintainability across mobile and web channels.

## Decisions

1. **Monorepo Architecture with Single Authoritative Backend**:
   - Single Node.js + Express + TypeScript service (`services/api`) as the single source of truth for all accounting rules, permissions, and business transactions.
   - Mobile and web clients do not contain independent business accounting calculation engines; they communicate with this authoritative backend.
2. **Double-Entry General Ledger as Core Engine**:
   - Every financial transaction is booked as balanced debit and credit entries.
   - Cashbox is not an independent ledger; it represents the Cash Asset account on the general ledger.
3. **Integer Minor Currency Units**:
   - All monetary figures are stored as integer minor units (Poisha for BDT) to eliminate floating-point rounding bugs.
4. **Offline Mobile First**:
   - Flutter mobile app maintains a local SQLite database with an append-only synchronization queue with idempotency keys.
5. **No Production Git or Dependency Execution in Step 01**:
   - Foundation established cleanly without premature container instantiation or remote dependency side effects.

## Consequences
- Guarantees financial auditability and zero cross-tenant data leakage.
- Eliminates discrepancy between Cashbox and financial reports.
- Simplifies multi-platform synchronization.
