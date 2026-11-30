
<div align="center">

# techyTally

### Simple Accounting. Smarter Business.

**A Bengali-first digital accounting and business management platform for modern businesses.**

**Digital Khata · Accounting · Inventory · POS · Invoicing · Financial Reporting**

[![Development Status](https://img.shields.io/badge/status-active%20development-16C2FF?style=flat-square)](https://github.com/shakhawwat/techTally)
![Web](https://img.shields.io/badge/web-React%20%2B%20TypeScript-0F172A?style=flat-square)
![Mobile](https://img.shields.io/badge/mobile-Flutter-16C2FF?style=flat-square)
![Backend](https://img.shields.io/badge/API-Node.js%20%2B%20Express-0F172A?style=flat-square)
![License](https://img.shields.io/badge/license-proprietary-lightgrey?style=flat-square)

**Developed by [Techy Fellow Limited](https://www.techyfellow.com)** · **বাংলা + English**

[Project Overview](#overview) · [Capabilities](#capabilities) · [Architecture](#architecture) · [Quick Start](#quick-start) · [Development Status](#development-status)

</div>

---

## Overview

**techyTally** is a multi-tenant Software-as-a-Service (SaaS) platform that brings everyday business operations into a unified accounting workflow. It is designed for retailers, merchants, shop owners, entrepreneurs, and growing businesses that need a more structured alternative to paper ledgers and disconnected spreadsheets.

The product combines **Digital Khata**, customer and supplier balances, cash management, inventory, sales, purchases, invoices, point-of-sale operations, and financial reporting. Its accounting model uses balanced double-entry journals and **integer minor currency units (poisha)** to avoid floating-point errors in money calculations.

The codebase is a monorepo containing a **React web application**, a **Flutter mobile application**, a **Node.js/Express REST API**, a background worker, shared TypeScript contracts, and Docker-based local infrastructure.

> **Project maturity:** Active development. The repository contains implemented business modules and automated tests, but should not be assumed production-ready or fully deployed. Availability of individual features depends on the client, backend configuration, and third-party integrations.

## Capabilities

| Domain | Scope |
| --- | --- |
| **Digital Khata** | Customer/supplier ledgers, credit transactions, collections, payments, allocations, and outstanding balances. |
| **Core accounting** | Chart of accounts, balanced journals, reversal-oriented corrections, and financial reconciliation. |
| **Cashbox** | Cash activity, transaction tracking, and accounting-linked cash management. |
| **Inventory** | Product and stock records, inventory movements, stock tracking, and inventory analytics. |
| **Sales & purchases** | Operational transaction processing integrated with invoices and business accounting. |
| **Invoicing** | Invoice-related workflows and status tracking. |
| **Point of sale** | Retail checkout workflows, cart/billing operations, and receipts. |
| **Financial reporting** | Dashboard, profit and loss, balance sheet, cash flow, trial balance, general ledger, receivables, payables, and operational analytics. |
| **Business notes** | Business-scoped notes with categorization and management APIs. |
| **Customer engagement** | Due reminder preparation, group campaigns, message templates, manual WhatsApp sharing, and communication status tracking. |
| **Business administration** | Multiple businesses, tenant-scoped data, authentication, role-aware access, and business preferences. |
| **Backup foundation** | Backend backup metadata and protected backup/restore-verification workflows; actual operation depends on environment configuration. |

### Integration Boundaries

- **SMS:** The repository includes a provider-oriented messaging architecture. Real message delivery requires a configured, authorized provider; a mock or unconfigured adapter is **not** live delivery.
- **WhatsApp:** A prepared click-to-chat/share message is **not** proof that a customer received a message. Official API messaging requires a separate approved integration.
- **Wallets and payment gateways:** Screens or integration points should not be treated as activated financial services without a connected and authorized provider.
- **Offline access:** A staged development area. Do **not** assume offline financial posting or automatic replay of accounting transactions is supported.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Web** | React 18, TypeScript, Vite, Vitest |
| **Mobile** | Flutter, Dart, Material widgets, localization |
| **Backend** | Node.js 20+, Express, TypeScript, Zod |
| **Database** | MongoDB 7, Mongoose; local single-node replica set for transaction development |
| **Caching and Workers** | Redis 7, Node.js/TypeScript worker |
| **Mobile Local Storage** | SQLite via `sqflite`; secure-storage package available |
| **Authentication** | JWT-based authentication and Argon2 dependency |
| **Infrastructure** | Docker Compose, Nginx |
| **Shared Contracts** | TypeScript workspace packages |

---

## Architecture

```mermaid
flowchart TB
    Web[React Web App] --> API[Express REST API]
    Mobile[Flutter Mobile App] --> API

    API --> Auth[Authentication & Business Access]
    API --> Domain[Khata · Accounting · POS · Reports · Business Tools]

    Domain --> Mongo[(MongoDB Replica Set)]
    API --> Redis[(Redis)]

    Worker[Background Worker] --> Redis
    Worker --> Mongo
```

### Repository Structure

```text
techTally/
├── apps/
│   ├── web/                  # React + TypeScript web application
│   └── mobile/               # Flutter Android/iOS application
│
├── services/
│   ├── api/                  # Express API and domain modules
│   └── worker/               # Background job worker
│
├── packages/
│   ├── contracts/            # Shared API types and contracts
│   └── config/               # Shared application/tooling configuration
│
├── infrastructure/
│   ├── docker/               # Container build definitions
│   └── nginx/                # Reverse proxy configuration
│
├── docs/                     # Architecture, API, and development documents
├── scripts/                  # Project utility scripts, where present
│
├── docker-compose.yml        # Development services and applications
├── .env.example              # Example configuration — no real secrets
├── package.json              # npm workspace scripts
└── README.md
```

This illustrates the primary layout; additional files and directories may be present.

### Backend Modules

The versioned REST API is mounted under **`/api/v1`**.

Registered modules include:

- Authentication (`auth`)
- Business management (`businesses`)
- General accounting (`accounting`)
- Customer and supplier contacts (`contacts`)
- Digital Khata (`khata`)
- Cashbox (`cashbox`)
- Inventory (`inventory`)
- Sales (`sales`)
- Purchases (`purchases`)
- Invoices (`invoices`)
- Point of Sale (`pos`)
- Financial Reports (`reports`)
- Business Notes (`business-notes`)
- Messaging (`messaging`)
- Reminders (`reminders`)
- Business Settings (`business-settings`)
- Backups (`backups`)

---

## Quick Start

### Prerequisites

Ensure the following tools are installed:

- **Node.js 20+**
- **npm 10+**
- **Docker Engine**
- **Docker Compose**
- **Flutter SDK** (for mobile development)
- **Android SDK** (for Android builds)
- An appropriate Apple development toolchain for iOS builds

Flutter package constraints require Flutter 3.19+ and Dart 3.3+.

> These instructions describe local development, not production deployment. Docker configuration includes development-only settings and must be hardened before any public deployment.

### 1. Clone the Repository

```bash
git clone https://github.com/shakhawwat/techTally.git
cd techTally
```

If you already have the project locally, open its existing root folder instead of cloning a second copy.

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Review `.env` and replace placeholder secrets with local development values.

**Never commit `.env` or production credentials.**

The template documents host-based and container-based database connection values.

### 3. Start MongoDB and Redis

```bash
docker compose up -d mongodb redis mongodb-init

docker compose ps
```

### Development Service Ports

| Service | Host Address | Purpose |
| --- | --- | --- |
| MongoDB | `127.0.0.1:27019` | Local replica-set database |
| Redis | `127.0.0.1:6380` | Cache and background coordination |
| API | `127.0.0.1:4000` | REST service |
| Web | `127.0.0.1:3000` | Web application |
| Nginx | `127.0.0.1:8085` | Optional Compose reverse proxy |

**Data safety:** The Compose file defines named persistent volumes. Avoid `docker compose down -v` unless you intentionally want to destroy local data.

### 4. Install JavaScript Dependencies

```bash
npm install
```

### 5. Run the Backend

From the project root:

```bash
npm run dev --workspace @techytally/api
```

API default address:

```text
http://localhost:4000
```

Health check:

```bash
curl http://127.0.0.1:4000/api/v1/health/live
```

A liveness response does not by itself prove that MongoDB, Redis, or every business module is ready. Use the readiness endpoint and logs when troubleshooting.

### 6. Run the React Web Application

Open another terminal:

```bash
npm run dev --workspace @techytally/web
```

Web application:

```text
http://localhost:3000
```

The web development server proxies `/api` traffic to the backend on port `4000`.

### 7. Start the Background Worker

When background processing is required:

```bash
npm run dev --workspace @techytally/worker
```

### 8. Run the Flutter Mobile App

```bash
cd apps/mobile

flutter pub get

flutter run
```

For Android emulators or physical devices, configure the mobile API endpoint using an address reachable from the device.

`localhost` inside an emulator is not your Ubuntu host.

### Alternative: Start the Docker Compose Stack

```bash
docker compose up -d --build

docker compose ps
```

The Compose stack includes MongoDB, Redis, API, worker, web, and Nginx.

This is a **development setup**. Do not expose it publicly without replacing development secrets, introducing appropriate database authentication and transport security, and reviewing deployment configuration.

---

## Developer Commands

Run these commands from the repository root.

### TypeScript Type Checking

```bash
npm run typecheck
```

### Build All Workspaces

```bash
npm run build
```

### Run JavaScript/TypeScript Tests

```bash
npm test
```

### Web Frontend Tests

```bash
npm run test --workspace @techytally/web
```

### Backend Tests

```bash
npm run test --workspace @techytally/api
```

### Flutter Analysis and Tests

```bash
cd apps/mobile

flutter analyze

flutter test
```

These commands reflect the checked-in package scripts. **Current test results are not claimed by this README.**

For historical milestone test reports, consult:

[`docs/development/project-status.md`](docs/development/project-status.md)

---

## Data Integrity & Security Principles

techyTally is designed around several rules that are particularly important for accounting software.

### 1. Tenant Isolation

Business-owned resources must be accessed only within the authenticated, authorized business context.

### 2. Double-Entry Accounting

Financial operations must post balanced debit and credit entries.

Journal corrections should preserve audit history.

### 3. Financial Precision

Monetary calculations use integer minor currency units.

For Bangladeshi Taka, the minor unit is poisha.

This avoids binary floating-point rounding errors.

### 4. Idempotency

Sensitive financial operations should resist accidental duplicate submissions and transaction replay.

### 5. Role-Based Access Control

Staff should access only permitted business capabilities.

### 6. Traceability

Accounting entries and customer communication outcomes must distinguish completed operations from requests, previews, or failed attempts.

### 7. Offline Financial Safety

Never assume an offline checkout or customer collection has been posted unless the authoritative backend confirms it.

> **Security notice:** This is not a security certification. Production use requires independent configuration review, threat modeling, backup recovery testing, access-control verification, monitoring, and operational hardening.

---

## Development Status

**Status: Active Development**

The checked-in code and development documentation show that the project has progressed beyond its initial scaffold.

The backend registers financial modules, reporting, notes, reminders, messaging, business settings, and backup routes.

The web and mobile packages include automated testing infrastructure.

| Component | Current Status |
| --- | --- |
| Core accounting backend | Implemented in repository; verify with local tests |
| Digital Khata | Implemented in repository; verify with local tests |
| Cashbox | Implemented in repository; verify with local tests |
| Inventory | Implemented in repository; verify with local tests |
| Sales & Purchases | Implemented in repository; verify with local tests |
| Invoicing | Implemented in repository; verify with local tests |
| POS | Implemented in repository; verify with local tests |
| Financial reporting | Implemented in repository; verify with local tests |
| React Web Application | Present; functionality varies by milestone |
| Flutter Mobile Application | Present; functionality varies by milestone |
| Business Notes | Backend module present |
| Customer Reminders | Backend module present |
| Messaging | Provider integration required |
| Business Settings | Backend module present |
| Backup System | Implementation present; operational verification required |
| Offline-First Synchronization | In progress / verify locally |
| Production Deployment | Not certified |

**Important:** Real SMS delivery, official WhatsApp messaging, external payments, and production backup readiness require separate configuration and verification.

The development status document contains milestone-level implementation and test reports, but may lag behind local work.

Before release, reconcile documentation against the actual source, builds, and live acceptance tests.

---

## Roadmap

Development areas under consideration or active work include:

- Secure offline read-only snapshots and reconnection refresh
- Safe non-financial offline editing
- Conflict-aware data synchronization
- Consistent web and mobile workflows
- Accessibility and performance improvements
- Authorized SMS and WhatsApp provider integrations
- Operational backup verification
- Secure recovery procedures
- Production monitoring
- Release automation
- Production security hardening

A roadmap item is not a promise of completed functionality or a delivery date.

---

## Troubleshooting

| Problem | Suggested Check |
| --- | --- |
| MongoDB connection refused | Verify `docker compose ps`, port `27019`, and `.env` database configuration |
| MongoDB transactions unavailable | Confirm the replica set `rs0` has an elected primary |
| Redis connection refused | Verify port `6380` and Redis service health |
| React cannot connect to API | Confirm the backend is running on port `4000` |
| Flutter cannot connect to API | Configure a device-reachable API address instead of assuming `localhost` |
| npm workspace error | Execute workspace commands from the monorepo root |
| Unexpected financial totals | Inspect tenant context, posting state, date scope, and reconciliation before changing data |

---

## Documentation

Detailed engineering and development information is available in the [`docs/`](docs/) directory.

Important references include:

- [`Project Status`](docs/development/project-status.md) — Development milestones and historical test results
- `docs/architecture/` — Architecture descriptions, where present
- `docs/api/` — Backend API reference material, where present

---

## Contributing & Responsible Disclosure

techyTally is maintained as a company product.

Public repository visibility does **not** mean the project is open source.

Before submitting changes or reusing code, contact the project maintainers.

If you identify a security vulnerability, avoid posting exploit details, credentials, or personal data in a public issue.

Contact the maintainers privately through the official company website.

---

## License & Ownership

**Copyright © Techy Fellow Limited. All rights reserved.**

The root package is marked `UNLICENSED`.

Unless a separate license file or written permission grants rights, no open-source license is provided for copying, redistributing, or commercially reusing this source.

---

<div align="center">

## techyTally

### Simple Accounting. Smarter Business.

**Built by [Techy Fellow Limited](https://www.techyfellow.com)**

[GitHub Repository](https://github.com/shakhawwat/techTally) · [Official Website](https://www.techyfellow.com)

**© Techy Fellow Limited. All Rights Reserved.**

</div>
