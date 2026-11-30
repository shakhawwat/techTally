# techyTally — Engineering Development Guide

## 1. Prerequisites

To work on techyTally, developers require:
- **Node.js**: `>= 20.0.0`
- **npm**: `>= 10.0.0`
- **Flutter SDK**: `>= 3.19.0` (Dart `>= 3.3.0`)
- **Docker & Docker Compose**: Docker Engine `>= 24.0.0`
- **MongoDB**: Community Server `>= 7.0` (or Docker container)
- **Redis**: `>= 7.2` (or Docker container)

---

## 2. Monorepo Organization

This repository is structured as an npm multi-workspace monorepo with parallel Flutter mobile development:

```text
techyTally/
├── apps/
│   ├── mobile/         # Flutter application (Dart)
│   └── web/            # React + TypeScript + Vite web client
├── services/
│   ├── api/            # Express REST API (TypeScript)
│   └── worker/         # Background processing worker (TypeScript)
├── packages/
│   ├── contracts/      # Authoritative DTOs and contracts
│   └── config/         # Shared configuration presets
├── infrastructure/     # Dockerfiles, Compose specs, and Nginx reverse proxy
└── docs/               # System and database documentation
```

---

## 3. Strict Development Rules

1. **Mandatory Tenant Scoping**:
   Every database query targeting business records must filter by `businessId`. Never write repository queries that lack `businessId` in the root criteria.
2. **Double-Entry Discipline**:
   Financial ledger records (`journal_entries`) must never be edited or deleted in-place. If an entry is mistaken, a compensatory reversing entry must be authored.
3. **No Floating-Point Math for Currency**:
   Always work in minor units (Poisha / cents) represented as integers. Only format into decimal representations at the presentation layer.
4. **Offline Mobile Sync**:
   Mobile mutations must be recorded to SQLite with an idempotency key before attempting synchronization with the authoritative backend.
5. **No Production Secrets in Source**:
   Environment secrets must be loaded strictly through environment variables. Use `.env.example` as a template.
