import { CommunicationStatus } from '@techytally/contracts';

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

/**
 * Default safe adapter in production when no SMS provider is configured.
 * Rejects sending with INTEGRATION_REQUIRED and does NOT fabricate delivery.
 */
export class UnconfiguredSmsAdapter implements SmsProviderAdapter {
  public readonly providerName = 'UNCONFIGURED';

  public async validateConfiguration(): Promise<boolean> {
    return false;
  }

  public async sendMessage(_request: SmsSendRequest): Promise<SmsSendResult> {
    return {
      success: false,
      status: CommunicationStatus.FAILED,
      errorCode: 'INTEGRATION_REQUIRED',
      errorMessage:
        'INTEGRATION_REQUIRED: SMS gateway provider is not configured. Real SMS transmission is halted until authorized provider credentials are provided in business/environment settings.'
    };
  }

  public async getDeliveryStatus(_providerMessageId: string): Promise<CommunicationStatus> {
    return CommunicationStatus.UNKNOWN;
  }
}

/**
 * Isolated test adapter used exclusively inside automated unit tests.
 */
export class MockSmsAdapter implements SmsProviderAdapter {
  public readonly providerName = 'MOCK_TEST_GATEWAY';
  public sentMessages: SmsSendRequest[] = [];
  public shouldSimulateFailure = false;
  public simulatedFailureError = 'CARRIER_REJECTED';

  public async validateConfiguration(): Promise<boolean> {
    return true;
  }

  public async sendMessage(request: SmsSendRequest): Promise<SmsSendResult> {
    if (this.shouldSimulateFailure) {
      return {
        success: false,
        status: CommunicationStatus.FAILED,
        errorCode: this.simulatedFailureError,
        errorMessage: 'Simulated carrier delivery failure.'
      };
    }

    this.sentMessages.push(request);
    return {
      success: true,
      providerMessageId: `mock_msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      status: CommunicationStatus.SENT_TO_PROVIDER
    };
  }

  public async getDeliveryStatus(_providerMessageId: string): Promise<CommunicationStatus> {
    return CommunicationStatus.DELIVERED;
  }

  public reset(): void {
    this.sentMessages = [];
    this.shouldSimulateFailure = false;
  }
}

export class SmsGatewayManager {
  private static activeAdapter: SmsProviderAdapter = new UnconfiguredSmsAdapter();

  public static getAdapter(): SmsProviderAdapter {
    return this.activeAdapter;
  }

  public static setAdapter(adapter: SmsProviderAdapter): void {
    this.activeAdapter = adapter;
  }

  public static resetToDefault(): void {
    this.activeAdapter = new UnconfiguredSmsAdapter();
  }
}
