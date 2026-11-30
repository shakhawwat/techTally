# techyTally — System Architecture Overview

## 1. Executive Summary

**techyTally** is a multi-tenant digital business accounting and operations management SaaS platform built by Techy Fellow Limited. The product targets small-to-medium businesses, retail shop owners, wholesale merchants, and growing organizations in Bangladesh and emerging markets.

- **Brand Color**: `#16C2FF`
- **Tagline**: Simple Accounting. Smarter Business. (সহজ হিসাব। স্মার্ট ব্যবসা।)
- **Primary Languages**: Bengali and English

---

## 2. Core Architectural Principles

1. **Single Authoritative Backend**: A single Node.js + Express + TypeScript service (`services/api`) provides the single source of truth for business logic, data validation, and accounting ledgers across all clients.
2. **Tenant Isolation by Design**: Multi-tenancy is enforced at the data layer. Every business-owned document and cache entry is partitioned by a validated `businessId`. Cross-tenant data leakage is strictly prohibited.
3. **Double-Entry General Ledger**: Financial integrity is guaranteed via an immutable double-entry journal. Every financial action (sale, purchase, cashbox movement, expense, customer debt) is recorded as balancing debits and credits.
4. **Minor Currency Unit Storage**: All financial quantities are stored as 64-bit integer minor currency units (e.g. Poisha in BDT, cents in USD) to completely avoid IEEE-754 floating point inaccuracies.
5. **Offline-First Mobile Architecture**: The Flutter mobile client maintains a local SQLite database and an offline sync queue to support uninterrupted shop operations during internet outages.
6. **Separation of Concerns**: The platform maintains strict architectural boundaries between the merchant-facing **Business Portal** and the operator-facing **SaaS Admin Portal**.

---

## 3. High-Level System Topology

```
+-------------------------------------------------------------------------+
|                                CLIENTS                                  |
|                                                                         |
|  +------------------------+      +-----------------------------------+  |
|  |     Flutter Mobile     |      |       React Web Application       |  |
|  |   (Android & iOS)      |      |  +---------------+ +-----------+  |  |
|  |                        |      |  |Business Portal| |SaaS Admin |  |  |
|  | [SQLite Offline Cache] |      |  +---------------+ +-----------+  |  |
|  +-----------+------------+      +-----------------+-----------------+  |
+--------------|-------------------------------------|--------------------+
               |                                     |
               | HTTPS / WSS                         | HTTPS
               v                                     v
+-------------------------------------------------------------------------+
|                           EDGE / PROXY TIER                             |
|                                                                         |
|                         Nginx Reverse Proxy                             |
|                  SSL Termination, Rate Limiting, CORS                   |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                           APPLICATION TIER                              |
|                                                                         |
|  +-------------------------------+     +-----------------------------+  |
|  |        techyTally API         |     |      techyTally Worker      |  |
|  |   Node.js + Express (TS)      |     |    Node.js (TypeScript)     |  |
|  |                               |     |                             |  |
|  | - Auth & Tenancy Middleware   |     | - Scheduled Reconciliations |  |
|  | - Double-Entry Ledger Core    |     | - PDF Report Generation     |  |
|  | - Invoicing, Inventory, Sales |     | - SMS Reminders & Push (FCM)|  |
|  +---------------+---------------+     +--------------+--------------+  |
+------------------|------------------------------------|-----------------+
                   |                                    |
                   v                                    v
+-------------------------------------------------------------------------+
|                             DATA TIER                                   |
|                                                                         |
|  +-------------------------------+     +-----------------------------+  |
|  |            MongoDB            |     |            Redis            |  |
|  |                               |     |                             |  |
|  | - Multi-tenant business data  |     | - Job Queues & Events       |  |
|  | - Immutable Journal Entries   |     | - Token Denylist & Sessions |  |
|  | - Audited Financial Records   |     | - Real-time Rate Limiting   |  |
|  +-------------------------------+     +-----------------------------+  |
+-------------------------------------------------------------------------+
```

---

## 4. Subsystem Roles & Responsibilities

| Subsystem | Technology | Purpose |
|---|---|---|
| `apps/mobile` | Flutter (Dart, Material 3) | Primary client for shop owners and cashiers; supports offline operation via SQLite and background delta sync. |
| `apps/web` | React 18, Vite, TypeScript | Responsive desktop portal for businesses (inventory management, detailed reporting) and SaaS administration. |
| `services/api` | Node.js, Express, TypeScript | Authoritative REST API enforcing tenancy, auth, accounting rules, and transaction processing. |
| `services/worker` | Node.js, TypeScript | Asynchronous worker executing offloaded jobs (PDF statements, SMS reminders, batch sync, cleanup). |
| `packages/contracts` | TypeScript | Shared DTOs, request/response models, enums, and error contracts. |
| `packages/config` | TypeScript | Shared runtime configurations, branding constants, and environment presets. |
| `infrastructure/docker` | Docker, Docker Compose | Production-mirrored development containers for local orchestration. |
| `infrastructure/nginx` | Nginx Alpine | Reverse proxy routing web requests and API traffic under unified domain routing. |

---

## 5. Security & Isolation

- **Authentication**: Argon2/Bcrypt password hashing with short-lived JWT access tokens (15m) and cryptographically random refresh tokens (7d) stored in Redis with revocation capabilities.
- **Tenant Authorization**: Every business request is authenticated and authorized via a tenant membership check. An access token binds the active `userId` and `businessId`.
- **Audit Trails**: All state mutations and ledger adjustments write immutable audit log records capturing actor, IP address, timestamp, previous state, and changed values.
