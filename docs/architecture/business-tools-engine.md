# Business Tools Engine Architecture

## Overview
The Business Tools Engine provides productivity tools and configurations for businesses operating on **techyTally** (Techy Fellow Limited). It encapsulates:
1. **Business Notes**: Fast, persistent, categorized notes with pinning, full-text searching, archiving, and idempotent import.
2. **Business Preferences & Settings**: Language, timezone, currency, reminder thresholds, messaging credentials, and backup policies.

---

## 1. Business Notes Subsystem

### Domain Model
`BusinessNoteModel` is stored in MongoDB with the following schema:
- `publicId`: Unique identifier (`bn_<base36_timestamp>_<hex>`).
- `businessPublicId`: Tenant scoping key (`biz_...`).
- `title`: String (1 to 200 characters).
- `content`: String (1 to 10,000 characters).
- `category`: Enum `NoteCategory` (`GENERAL`, `CUSTOMER`, `SUPPLIER`, `PURCHASE`, `SALE`, `IMPORTANT`, `OTHER`).
- `isPinned`: Boolean for quick dashboard access.
- `status`: Enum `NoteStatus` (`ACTIVE`, `ARCHIVED`).
- `clientLocalId`: Optional UUID generated offline for idempotent client synchronization.
- Compound Indexing: `{ businessPublicId: 1, status: 1, isPinned: -1, createdAt: -1 }`, `{ businessPublicId: 1, clientLocalId: 1 }`.

### Safe Offline Import & Deduplication
To support offline creation in Flutter mobile and React web applications without cellular connectivity:
- The client generates a `clientLocalId` (UUID v4).
- When reconnecting, `POST /businesses/:businessId/notes/import` batches notes.
- The service performs an atomic lookup by `(businessPublicId, clientLocalId)`.
- Existing notes are skipped; missing notes are inserted.
- The response returns `{ importedCount, skippedCount, notes }`.

---

## 2. Business Settings & Preferences

### Domain Model
`BusinessSettingsModel` is stored per-tenant:
- `preferredLanguage`: `'bn'` (Bengali - default) or `'en'` (English).
- `businessTimezone`: Default `'Asia/Dhaka'`.
- `preferredCurrency`: Default `'BDT'`.
- `reminderPreferences`:
  - `enabled`: boolean.
  - `minimumDueAmountMinor`: integer (default 5,000 poisha = ৳50.00).
  - `defaultChannel`: `SMS` or `WHATSAPP`.
  - `reminderFrequencyDays`: integer (default 7 days).
  - `autoRemindersEnabled`: boolean.
  - `defaultTemplateId`: optional string.
- `messagingPreferences`:
  - `smsProvider`: `'NONE'` or `'CUSTOM'`.
  - `senderId`: optional alphanumeric brand mask.
  - `includeBusinessPhone`: boolean.
  - `smsConfigured`: boolean.
- `backupPreferences`:
  - `autoBackupEnabled`: boolean.
  - `retentionDays`: integer (default 30 days).

---

## 3. RBAC & Multi-Tenant Security
- Notes viewing: `BusinessPermission.NOTES_READ` (Owner, Admin, Manager, Cashier, Viewer).
- Notes modification: `BusinessPermission.NOTES_MANAGE` (Owner, Admin, Manager, Cashier).
- Settings viewing: `BusinessPermission.BUSINESS_SETTINGS_READ` (Owner, Admin, Manager, Cashier, Viewer).
- Settings modification: `BusinessPermission.BUSINESS_SETTINGS_MANAGE` (Owner, Admin).
- Every mutation records an immutable audit log entry via `AuditService.record`.
