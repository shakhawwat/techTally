# techyTally

**Simple Accounting. Smarter Business.**

A modern, multi-tenant digital business accounting and management SaaS platform engineered by Techy Fellow Limited for small businesses, shop owners, merchants, and growing enterprises.

---

## Brand Identity

- **Product Name**: techyTally
- **Primary Brand Color**: `#16C2FF` (Vibrant Cyan Blue)
- **Tagline**: Simple Accounting. Smarter Business.
- **Supported Languages**: Bengali (বাংলা) & English (EN)

---

## Architectural Highlights

- **Mobile Client**: Flutter + Dart (Material 3, offline-first SQLite cache, sync engine)
- **Web Applications**: React + TypeScript + Vite (Unified responsive application shell with strict separation between Business Portal and SaaS Admin)
- **Backend API**: Node.js + Express + TypeScript (Modular monolith with strict module boundaries, tenant isolation, centralized error handling, and request tracing)
- **Offline / Local Database**: SQLite (mobile client)
- **Primary Operational Database**: MongoDB (multi-tenant collections scoped by `businessId`, minor currency integer units)
- **Cache & Message Broker**: Redis (session caching, rate limiting, pub/sub, asynchronous job queues)
- **Background Worker**: Node.js + TypeScript (asynchronous report generation, notifications, scheduled reconciliations)
- **Push Notifications**: Firebase Cloud Messaging (FCM)
- **Infrastructure & Proxy**: Docker Compose orchestration & Nginx reverse proxy

---

## Repository & Monorepo Structure

```text
techyTally/
├── apps/
│   ├── mobile/         # Flutter cross-platform mobile app (Android & iOS)
│   └── web/            # React + TypeScript + Vite web portal (Business & SaaS Admin)
├── services/
│   ├── api/            # Primary backend REST API (Express + TypeScript)
│   └── worker/         # Asynchronous background job worker (Node.js + TypeScript)
├── packages/
│   ├── contracts/      # Shared DTOs, API contracts, interfaces, and schemas
│   └── config/         # Shared configuration presets (ESLint, TS, formatting)
├── infrastructure/
│   ├── docker/         # Dockerfiles for api, worker, web, and auxiliary services
│   ├── nginx/          # Nginx reverse proxy configuration
│   └── monitoring/     # Observability and metrics configurations
├── docs/               # System architecture, database design, and API documentation
├── scripts/            # Automation scripts for database migrations, seeding, maintenance
└── tests/              # End-to-end integration test suites
```

---

## Engineering Guidelines & Standards

1. **Multi-Tenant Data Isolation**: Every business-owned record in MongoDB and local SQLite must be strictly scoped to a validated `businessId`.
2. **Financial Precision**: All monetary values are represented as 64-bit integer minor currency units (e.g., Poisha / Cents) to prevent floating-point rounding errors.
3. **Double-Entry General Ledger**: The Cashbox and Khata modules reflect ledger accounts governed by balanced debit/credit journal entries; there is no secondary, unreconciled ledger.
4. **Bilingual by Design**: Every user-facing UI component must support localization keys for English and Bengali.
5. **Offline Capability**: Mobile workflows record transactions in local SQLite storage with deterministic sync queue tracking.

---

## Step 01 Notice

This codebase is initialized at **Phase 00 / Step 01 (Foundation)**. No external network dependencies have been fetched, containers started, or remote git interactions performed.
