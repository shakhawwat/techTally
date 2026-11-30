# Business Tools, Reminders & Backup API Reference

## Base URL
`/api/v1`

---

## 1. Business Notes

### `POST /businesses/:businessId/notes`
Creates a persistent business note.
- **Permission**: `NOTES_MANAGE`
- **Body**:
  ```json
  {
    "title": "Restock rice inventory",
    "content": "Contact supplier on Monday morning for bulk purchase.",
    "category": "PURCHASE",
    "isPinned": true
  }
  ```
- **Response**: `201 Created`

### `GET /businesses/:businessId/notes`
Lists notes with optional filtering.
- **Permission**: `NOTES_READ`
- **Query Parameters**:
  - `category`: `GENERAL` | `CUSTOMER` | `SUPPLIER` | `PURCHASE` | `SALE` | `IMPORTANT` | `OTHER`
  - `status`: `ACTIVE` | `ARCHIVED`
  - `search`: string
  - `isPinned`: `true` | `false`
  - `limit`: number
  - `skip`: number

### `POST /businesses/:businessId/notes/import`
Idempotent batch import of offline-created notes.
- **Permission**: `NOTES_MANAGE`
- **Body**:
  ```json
  {
    "notes": [
      {
        "clientLocalId": "uuid-v4-string",
        "title": "Offline note",
        "content": "Drafted offline",
        "category": "GENERAL",
        "isPinned": false
      }
    ]
  }
  ```

---

## 2. Customer Reminders & Group Campaigns

### `POST /businesses/:businessId/reminders/preview`
Pre-calculates eligible recipients based on live Khata subledger balances.
- **Permission**: `REMINDERS_READ`
- **Body**:
  ```json
  {
    "channel": "WHATSAPP",
    "minDueMinor": 5000
  }
  ```

### `POST /businesses/:businessId/reminders`
Dispatches or prepares a single customer reminder.
- **Permission**: `REMINDERS_SEND`
- **Body**:
  ```json
  {
    "contactId": "cnt_12345",
    "channel": "SMS",
    "templateId": "tmpl_custom_reminder"
  }
  ```

### `POST /businesses/:businessId/reminders/campaigns` (alias: `/reminders/group`)
Dispatches a group due reminder campaign (max 100 batch limit).
- **Permission**: `REMINDERS_SEND`
- **Body**:
  ```json
  {
    "name": "Weekly Due Drive",
    "channel": "SMS",
    "minDueMinor": 100000
  }
  ```

---

## 3. Messaging & Communications

### `GET /businesses/:businessId/message-templates`
Lists available starter and custom messaging templates.
- **Permission**: `MESSAGING_READ`

### `POST /businesses/:businessId/message-templates`
Creates a custom messaging template.
- **Permission**: `MESSAGING_MANAGE`
- **Body**:
  ```json
  {
    "name": "VIP Customer Due Alert",
    "content": "জনাব {customer_name}, {business_name}-এ আপনার বকেয়া ৳{amount_due}।",
    "templateType": "PAYMENT_DUE_REMINDER",
    "language": "bn"
  }
  ```

### `POST /businesses/:businessId/communications/share-link`
Generates a pre-filled, URL-encoded WhatsApp share link and logs a communication audit record in `PREPARED` status.
- **Permission**: `MESSAGING_MANAGE`

### `GET /businesses/:businessId/communications`
Queries immutable communication audit logs.
- **Permission**: `MESSAGING_READ`

---

## 4. Business Settings

### `GET /businesses/:businessId/settings`
Retrieves or initializes business preferences.
- **Permission**: `BUSINESS_SETTINGS_READ`

### `PATCH /businesses/:businessId/settings`
Updates business settings.
- **Permission**: `BUSINESS_SETTINGS_MANAGE`
- **Body**:
  ```json
  {
    "preferredLanguage": "bn",
    "businessTimezone": "Asia/Dhaka",
    "reminderPreferences": {
      "enabled": true,
      "minimumDueAmountMinor": 5000,
      "defaultChannel": "WHATSAPP"
    }
  }
  ```

---

## 5. Secure Backup & Verification

### `GET /businesses/:businessId/backups/status`
Returns truthful backup status, last backup/verification timestamps, and tool availability.
- **Permission**: `BACKUP_STATUS`

### `POST /businesses/:businessId/backups`
Initiates encrypted database backup using `mongodump` and AES-256-GCM.
- **Permission**: `BACKUP_STATUS`

### `POST /businesses/:businessId/backups/:backupId/verify`
Runs isolated restore verification in an ephemeral test database and validates trial balance reconciliation.
- **Permission**: `BACKUP_STATUS`
