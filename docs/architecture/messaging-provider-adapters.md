# Messaging Provider Adapters Architecture

## Overview
techyTally enforces an enterprise messaging architecture supporting SMS providers and WhatsApp communications while safeguarding against carrier policy violations and unauthorized automation.

---

## 1. Agnostic Adapter Contract
Every SMS provider implements `SmsProviderAdapter`:

```typescript
export interface SmsSendRequest {
  businessId: string;
  recipientPhone: string;
  messageText: string;
  idempotencyKey?: string;
  senderId?: string;
}

export interface SmsSendResult {
  success: boolean;
  providerMessageId?: string;
  status: CommunicationStatus;
  errorCode?: string;
  errorMessage?: string;
}

export interface SmsProviderAdapter {
  readonly providerName: string;
  validateConfiguration(): Promise<boolean>;
  sendMessage(request: SmsSendRequest): Promise<SmsSendResult>;
  getDeliveryStatus?(providerMessageId: string): Promise<CommunicationStatus>;
}
```

---

## 2. Default & Mock Adapters

### `UnconfiguredSmsAdapter`
- Installed by default in base application startup.
- `validateConfiguration()` returns `false`.
- Calling `sendMessage()` immediately returns:
  - `status: CommunicationStatus.FAILED`
  - `errorCode: 'INTEGRATION_REQUIRED'`
  - Descriptive message explaining that SMS gateway credentials must be configured.
- Rejects simulated dispatch in production to protect business credibility.

### `MockSmsAdapter`
- Dedicated for automated tests and CI environments.
- In-memory array of `sentMessages: SmsSendRequest[]`.
- Generates synthetic `providerMessageId: mock_msg_<timestamp>_<random>`.
- Allows configurable failure simulations via `shouldSimulateFailure = true`.

---

## 3. Communication Status Lifecycle
techyTally strictly avoids conflating statuses:
- `PREPARED`: Link or draft ready, awaiting user action.
- `MANUAL_SHARE_OPENED`: User tapped manual WhatsApp/SMS share link.
- `QUEUED`: Enqueued in Redis/worker queue for asynchronous transmission.
- `PROCESSING`: Picked up by background worker.
- `SENT_TO_PROVIDER`: Accepted by external SMS carrier gateway.
- `DELIVERED`: Carrier confirmed delivery via webhook or DLR query.
- `FAILED`: Carrier rejected delivery or credentials unconfigured.
- `CANCELLED`: Cancelled before transmission.
- `UNKNOWN`: Status could not be verified.

---

## 4. Bengali & English Starter Templates
Upon tenant initialization, `ensureStarterTemplates()` creates 10 immutable starter templates:
1. Friendly Payment Reminder (Bengali & English)
2. Payment Due Notice (Bengali & English)
3. Digital Khata Statement (Bengali & English)
4. Overdue Notice (Bengali & English)
5. Payment Received Confirmation (Bengali & English)

Whitelisted context placeholders:
`{business_name}`, `{customer_name}`, `{amount_due}`, `{due_date}`, `{invoice_number}`, `{payment_date}`.
