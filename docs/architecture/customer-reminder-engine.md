# Customer Reminder & Group Due Engine Architecture

## Overview
The Customer Due Reminder Engine coordinates debt recovery notifications across SMS and WhatsApp. It is strictly coupled with the authoritative General Ledger and Digital Khata subledgers to guarantee financial truthfulness.

---

## 1. Authoritative Due Reconciliation Invariant
Under no circumstances may a reminder communicate a fabricated, guessed, or cached debt amount.
- **Subledger Source of Truth**: Before previewing or dispatching any reminder, `ReminderService` queries `KhataService.getContactBalance(businessPublicId, contactPublicId)`.
- **Zero Due Prevention**: If `contactBalance.receivableDue <= 0`, any attempt to dispatch a reminder throws `SETTLED_DEBT_NO_DUE` with HTTP 400.
- **Ineligibility Reporting**: During batch preview, settled customers are marked with `isEligible: false` and `ineligibilityReason: 'SETTLED_DEBT: Customer has zero outstanding due.'`.

---

## 2. Notification Channels

### A. WhatsApp Manual Share Links
- techyTally strictly rejects unauthorized third-party unofficial WhatsApp scraping or background browser automation.
- Safe URI Generation:
  `WhatsAppHelper.generateShareUrl(recipientPhone, renderedMessage)`:
  - Validates and normalizes Bangladeshi phone numbers into international E.164 without plus sign (`8801XXXXXXXXX`).
  - Strict URL-encoding of Bengali Unicode glyphs and English text.
  - Returns `https://wa.me/8801XXXXXXXXX?text=...`.
- Records communication in `PREPARED` status with `channel: WHATSAPP`.

### B. SMS Gateway Integration
- Provider-agnostic adapter interface `SmsProviderAdapter`.
- Default unconfigured state: `UnconfiguredSmsAdapter` returns `errorCode: 'INTEGRATION_REQUIRED'` and HTTP 503.
- Test mock adapter: `MockSmsAdapter` records dispatches in memory.

---

## 3. Group Due Reminder Campaigns
- Endpoint: `POST /businesses/:businessId/reminders/campaigns` (alias: `/reminders/group`).
- Batch Limit: Maximum 100 recipients per campaign.
- Anti-Spam / Anti-Promotion Protection: Only contacts with verified net debit receivables are eligible.
- Audit Record:
  - Generates a parent `GroupReminderCampaignModel` (`cmp_...`).
  - Iterates through eligible contacts, validates balance per customer atomically, and spawns individual `CustomerReminderModel` (`rem_...`) and `CommunicationRecordModel` (`comm_...`).
