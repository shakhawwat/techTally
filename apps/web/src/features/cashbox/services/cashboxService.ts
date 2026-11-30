import { api } from '../../../core/api';
import type {
  CashboxSummaryPublic,
  CashboxTransactionsResponse,
  CashSessionPublic,
  ExpenseCategoryPublic,
} from '../types/cashbox.types';

function generateIdempotencyKey(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export const cashboxService = {
  async getSummary(businessId: string, drawerId = 'MAIN') {
    return api.request<CashboxSummaryPublic>(
      `/api/v1/businesses/${businessId}/cashbox/summary?drawerId=${encodeURIComponent(drawerId)}`
    );
  },

  async listTransactions(
    businessId: string,
    params: {
      page?: number;
      limit?: number;
      startDate?: string;
      endDate?: string;
    } = {}
  ) {
    const q = new URLSearchParams();
    if (params.page) q.set('page', params.page.toString());
    if (params.limit) q.set('limit', params.limit.toString());
    if (params.startDate) q.set('startDate', params.startDate);
    if (params.endDate) q.set('endDate', params.endDate);
    const queryString = q.toString() ? `?${q.toString()}` : '';
    return api.request<CashboxTransactionsResponse>(
      `/api/v1/businesses/${businessId}/cashbox/transactions${queryString}`
    );
  },

  async getCategories(businessId: string) {
    return api.request<{ categories: ExpenseCategoryPublic[] }>(
      `/api/v1/businesses/${businessId}/cashbox/categories`
    );
  },

  async getSessions(businessId: string, params: { page?: number; limit?: number } = {}) {
    const q = new URLSearchParams();
    if (params.page) q.set('page', params.page.toString());
    if (params.limit) q.set('limit', params.limit.toString());
    const queryString = q.toString() ? `?${q.toString()}` : '';
    return api.request<{ items: CashSessionPublic[]; total: number }>(
      `/api/v1/businesses/${businessId}/cashbox/sessions${queryString}`
    );
  },

  async getCurrentSession(businessId: string, drawerId = 'MAIN') {
    return api.request<{ session: CashSessionPublic | null }>(
      `/api/v1/businesses/${businessId}/cashbox/sessions/current?drawerId=${encodeURIComponent(drawerId)}`
    );
  },

  async openSession(
    businessId: string,
    data: {
      openingCountedPoisha: number;
      openingNotes?: string;
      drawerId?: string;
    }
  ) {
    return api.request<{ session: CashSessionPublic }>(
      `/api/v1/businesses/${businessId}/cashbox/sessions/open`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  async closeSession(
    businessId: string,
    sessionId: string,
    data: {
      closingCountedPoisha: number;
      closingNotes?: string;
      reconciliationNotes?: string;
    }
  ) {
    return api.request<{ session: CashSessionPublic }>(
      `/api/v1/businesses/${businessId}/cashbox/sessions/${sessionId}/close`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  async recordIncome(
    businessId: string,
    data: {
      amountPoisha: number;
      description: string;
      payerName?: string;
      receiptNumber?: string;
      transactionDate?: string;
      notes?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('csh-in');
    return api.request(
      `/api/v1/businesses/${businessId}/cashbox/income`,
      {
        method: 'POST',
        headers: { 'x-idempotency-key': ikey },
        body: JSON.stringify({ ...data, idempotencyKey: ikey }),
      }
    );
  },

  async recordExpense(
    businessId: string,
    data: {
      amountPoisha: number;
      description: string;
      categoryCode?: string;
      payeeName?: string;
      receiptNumber?: string;
      transactionDate?: string;
      notes?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('csh-exp');
    return api.request(
      `/api/v1/businesses/${businessId}/cashbox/expenses`,
      {
        method: 'POST',
        headers: { 'x-idempotency-key': ikey },
        body: JSON.stringify({ ...data, idempotencyKey: ikey }),
      }
    );
  },

  async recordCapitalDeposit(
    businessId: string,
    data: {
      amountPoisha: number;
      description: string;
      referenceNumber?: string;
      transactionDate?: string;
      notes?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('csh-dep');
    return api.request(
      `/api/v1/businesses/${businessId}/cashbox/capital/deposit`,
      {
        method: 'POST',
        headers: { 'x-idempotency-key': ikey },
        body: JSON.stringify({ ...data, idempotencyKey: ikey }),
      }
    );
  },

  async recordCapitalWithdrawal(
    businessId: string,
    data: {
      amountPoisha: number;
      description: string;
      referenceNumber?: string;
      transactionDate?: string;
      notes?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('csh-wdr');
    return api.request(
      `/api/v1/businesses/${businessId}/cashbox/capital/withdraw`,
      {
        method: 'POST',
        headers: { 'x-idempotency-key': ikey },
        body: JSON.stringify({ ...data, idempotencyKey: ikey }),
      }
    );
  },

  async recordTransfer(
    businessId: string,
    data: {
      direction: 'BANK_TO_CASH' | 'CASH_TO_BANK';
      amountPoisha: number;
      description: string;
      referenceNumber?: string;
      transactionDate?: string;
      notes?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('csh-trf');
    return api.request(
      `/api/v1/businesses/${businessId}/cashbox/transfers`,
      {
        method: 'POST',
        headers: { 'x-idempotency-key': ikey },
        body: JSON.stringify({ ...data, idempotencyKey: ikey }),
      }
    );
  },

  async reverseTransaction(
    businessId: string,
    voucherId: string,
    data: {
      reason: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('csh-rev');
    return api.request(
      `/api/v1/businesses/${businessId}/cashbox/vouchers/${voucherId}/reverse`,
      {
        method: 'POST',
        headers: { 'x-idempotency-key': ikey },
        body: JSON.stringify({ ...data, idempotencyKey: ikey }),
      }
    );
  },
};
