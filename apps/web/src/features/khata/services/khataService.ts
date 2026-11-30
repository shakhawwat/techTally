import { api } from '../../../core/api';
import type {
  ContactPublic,
  ContactBalanceSummaryPublic,
  KhataDashboardSummaryPublic,
  ContactStatementPublic,
  ContactType,
} from '../types/khata.types';

function generateIdempotencyKey(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export const khataService = {
  async getSummary(businessId: string) {
    return api.request<KhataDashboardSummaryPublic>(`/api/v1/businesses/${businessId}/khata/summary`);
  },

  async listContacts(businessId: string, params: { type?: ContactType; search?: string } = {}) {
    const q = new URLSearchParams();
    if (params.type) q.set('type', params.type);
    if (params.search) q.set('search', params.search);
    q.set('limit', '100');
    return api.request<ContactPublic[]>(`/api/v1/businesses/${businessId}/contacts?${q.toString()}`);
  },

  async getContact(businessId: string, contactId: string) {
    return api.request<ContactPublic>(`/api/v1/businesses/${businessId}/contacts/${contactId}`);
  },

  async createContact(
    businessId: string,
    data: {
      name: string;
      contactType: ContactType;
      phone?: string;
      email?: string;
      address?: string;
      creditLimitMinor?: number;
      notes?: string;
    }
  ) {
    return api.request<ContactPublic>(`/api/v1/businesses/${businessId}/contacts`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateContact(
    businessId: string,
    contactId: string,
    data: {
      name?: string;
      phone?: string;
      email?: string;
      address?: string;
      creditLimitMinor?: number;
      notes?: string;
    }
  ) {
    return api.request<ContactPublic>(`/api/v1/businesses/${businessId}/contacts/${contactId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async archiveContact(businessId: string, contactId: string) {
    return api.request<{ archived: boolean }>(`/api/v1/businesses/${businessId}/contacts/${contactId}`, {
      method: 'DELETE',
    });
  },

  async getContactBalance(businessId: string, contactId: string) {
    return api.request<ContactBalanceSummaryPublic>(`/api/v1/businesses/${businessId}/contacts/${contactId}/balance`);
  },

  async getContactStatement(
    businessId: string,
    contactId: string,
    filters: { fromDate?: string; toDate?: string } = {}
  ) {
    const q = new URLSearchParams();
    if (filters.fromDate) q.set('fromDate', filters.fromDate);
    if (filters.toDate) q.set('toDate', filters.toDate);
    const queryString = q.toString() ? `?${q.toString()}` : '';
    return api.request<ContactStatementPublic>(`/api/v1/businesses/${businessId}/contacts/${contactId}/statement${queryString}`);
  },

  async recordCreditSale(
    businessId: string,
    data: {
      contactId: string;
      amountMinor: number;
      date?: string;
      reference?: string;
      description?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('sale');
    return api.request(`/api/v1/businesses/${businessId}/khata/credit-sales`, {
      method: 'POST',
      headers: { 'x-idempotency-key': ikey },
      body: JSON.stringify({ ...data, idempotencyKey: ikey }),
    });
  },

  async recordCustomerCollection(
    businessId: string,
    data: {
      contactId: string;
      amountMinor: number;
      paymentMethod?: 'CASH' | 'BANK';
      date?: string;
      reference?: string;
      description?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('coll');
    return api.request(`/api/v1/businesses/${businessId}/khata/collections`, {
      method: 'POST',
      headers: { 'x-idempotency-key': ikey },
      body: JSON.stringify({ paymentMethod: 'CASH', ...data, idempotencyKey: ikey }),
    });
  },

  async recordCreditPurchase(
    businessId: string,
    data: {
      contactId: string;
      amountMinor: number;
      date?: string;
      reference?: string;
      description?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('purc');
    return api.request(`/api/v1/businesses/${businessId}/khata/credit-purchases`, {
      method: 'POST',
      headers: { 'x-idempotency-key': ikey },
      body: JSON.stringify({ ...data, idempotencyKey: ikey }),
    });
  },

  async recordSupplierPayment(
    businessId: string,
    data: {
      contactId: string;
      amountMinor: number;
      paymentMethod?: 'CASH' | 'BANK';
      date?: string;
      reference?: string;
      description?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('spay');
    return api.request(`/api/v1/businesses/${businessId}/khata/supplier-payments`, {
      method: 'POST',
      headers: { 'x-idempotency-key': ikey },
      body: JSON.stringify({ paymentMethod: 'CASH', ...data, idempotencyKey: ikey }),
    });
  },

  async recordOpeningBalance(
    businessId: string,
    data: {
      contactId: string;
      balanceType: 'RECEIVABLE' | 'PAYABLE';
      amountMinor: number;
      date?: string;
      notes?: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('opbal');
    return api.request(`/api/v1/businesses/${businessId}/khata/opening-balances`, {
      method: 'POST',
      headers: { 'x-idempotency-key': ikey },
      body: JSON.stringify({ ...data, idempotencyKey: ikey }),
    });
  },

  async reverseTransaction(
    businessId: string,
    data: {
      transactionId: string;
      reason: string;
      idempotencyKey?: string;
    }
  ) {
    const ikey = data.idempotencyKey || generateIdempotencyKey('rev');
    return api.request(`/api/v1/businesses/${businessId}/khata/reversals`, {
      method: 'POST',
      headers: { 'x-idempotency-key': ikey },
      body: JSON.stringify({ ...data, idempotencyKey: ikey }),
    });
  },
};
