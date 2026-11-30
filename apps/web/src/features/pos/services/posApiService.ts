import { api, ApiResponse } from '../../../core/api';
import { CacheRepository } from '../../../core/offline/cacheRepository';
import { ConnectivityService } from '../../../core/offline/connectivityService';
import { FinancialGuard } from '../../../core/offline/financialGuard';
import { OfflineAccessPolicy } from '../../../core/offline/offlineAccessPolicy';
import type {
  POSTerminalPublic,
  POSSessionPublic,
  POSProductLookupItem,
  POSCalculateCartInput,
  POSCartCalculationResult,
  POSCheckoutInput,
  POSCheckoutPublic,
  POSReceiptPublic,
  POSSummaryReport,
  POSDailyReport,
} from '@techytally/contracts';

export interface POSTransactionsResponse {
  transactions: POSCheckoutPublic[];
  total: number;
  page: number;
  limit: number;
}

export const posApiService = {
  // Product Search & Barcode Lookup
  async searchProducts(
    businessId: string,
    params: { q?: string; category?: string; limit?: number } = {}
  ): Promise<ApiResponse<POSProductLookupItem[]>> {
    const connectivity = ConnectivityService.getInstance();
    const cache = CacheRepository.getInstance();

    if (connectivity.isOnline()) {
      const query = new URLSearchParams();
      if (params.q) query.set('q', params.q);
      if (params.category) query.set('category', params.category);
      if (params.limit) query.set('limit', String(params.limit));

      const qs = query.toString();
      const url = `/api/v1/businesses/${businessId}/pos/products${qs ? `?${qs}` : ''}`;
      const res = await api.request<POSProductLookupItem[]>(url);

      if (res.success && res.data && !params.q && !params.category) {
        await cache.saveSnapshot({
          userId: 'web_user',
          businessId,
          dataType: OfflineAccessPolicy.typeProductCatalog,
          recordKey: 'pos_products',
          data: res.data,
        });
      }
      if (res.success) return res;
    }

    // Offline / fallback to cached POS products
    const cached = await cache.getSnapshot<POSProductLookupItem[]>({
      userId: 'web_user',
      businessId,
      dataType: OfflineAccessPolicy.typeProductCatalog,
      recordKey: 'pos_products',
    });

    if (cached) {
      let filtered = cached;
      if (params.q) {
        const qLower = params.q.toLowerCase();
        filtered = filtered.filter(
          (p) =>
            p.name.toLowerCase().includes(qLower) ||
            p.sku.toLowerCase().includes(qLower) ||
            (p.barcode && p.barcode.toLowerCase().includes(qLower))
        );
      }
      return {
        success: true,
        data: filtered,
      };
    }

    return {
      success: false,
      error: {
        code: 'OFFLINE_NO_CACHE',
        message: 'No cached product data available offline.',
      },
    };
  },

  // Non-mutating smart cart calculation
  async calculateCart(
    businessId: string,
    input: POSCalculateCartInput
  ): Promise<ApiResponse<POSCartCalculationResult>> {
    return api.request<POSCartCalculationResult>(
      `/api/v1/businesses/${businessId}/pos/checkout/preview`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  // Retail checkout transaction
  async checkout(
    businessId: string,
    input: POSCheckoutInput,
    idempotencyKey?: string
  ): Promise<ApiResponse<POSCheckoutPublic>> {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      return {
        success: false,
        error: { code: 'OFFLINE_BLOCKED', message: guard.messageBn }
      };
    }

    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['x-idempotency-key'] = idempotencyKey;
    }

    return api.request<POSCheckoutPublic>(
      `/api/v1/businesses/${businessId}/pos/checkout`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(input),
      }
    );
  },

  // Receipt retrieval
  async getReceipt(
    businessId: string,
    receiptNumber: string
  ): Promise<ApiResponse<POSReceiptPublic>> {
    return api.request<POSReceiptPublic>(
      `/api/v1/businesses/${businessId}/pos/receipts/${encodeURIComponent(receiptNumber)}`
    );
  },

  // Today's summary
  async getPOSSummary(businessId: string): Promise<ApiResponse<POSSummaryReport>> {
    return api.request<POSSummaryReport>(
      `/api/v1/businesses/${businessId}/pos/summary`
    );
  },

  // Daily POS report
  async getDailyReport(
    businessId: string,
    date?: string
  ): Promise<ApiResponse<POSDailyReport>> {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return api.request<POSDailyReport>(
      `/api/v1/businesses/${businessId}/pos/reports/daily${qs}`
    );
  },

  // Transaction history
  async listTransactions(
    businessId: string,
    params: {
      page?: number;
      limit?: number;
      search?: string;
      startDate?: string;
      endDate?: string;
      cashierPublicId?: string;
      checkoutType?: string;
    } = {}
  ): Promise<ApiResponse<POSTransactionsResponse>> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.cashierPublicId) query.set('cashierPublicId', params.cashierPublicId);
    if (params.checkoutType) query.set('checkoutType', params.checkoutType);

    const qs = query.toString();
    const url = `/api/v1/businesses/${businessId}/pos/transactions${qs ? `?${qs}` : ''}`;
    return api.request<POSTransactionsResponse>(url);
  },

  // Single transaction details
  async getTransaction(
    businessId: string,
    id: string
  ): Promise<ApiResponse<POSCheckoutPublic>> {
    return api.request<POSCheckoutPublic>(
      `/api/v1/businesses/${businessId}/pos/transactions/${id}`
    );
  },

  // Terminals
  async listTerminals(businessId: string): Promise<ApiResponse<POSTerminalPublic[]>> {
    return api.request<POSTerminalPublic[]>(
      `/api/v1/businesses/${businessId}/pos/terminals`
    );
  },

  async createTerminal(
    businessId: string,
    data: { terminalName: string; deviceInfo?: string }
  ): Promise<ApiResponse<POSTerminalPublic>> {
    return api.request<POSTerminalPublic>(
      `/api/v1/businesses/${businessId}/pos/terminals`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  // Shift Sessions
  async getActiveSession(businessId: string): Promise<ApiResponse<POSSessionPublic | null>> {
    return api.request<POSSessionPublic | null>(
      `/api/v1/businesses/${businessId}/pos/sessions/active`
    );
  },

  async openSession(
    businessId: string,
    data: { terminalPublicId?: string; openingCashMinor?: number; openingNote?: string }
  ): Promise<ApiResponse<POSSessionPublic>> {
    return api.request<POSSessionPublic>(
      `/api/v1/businesses/${businessId}/pos/sessions/open`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  async closeSession(
    businessId: string,
    data: { sessionPublicId?: string; closingCashMinor?: number; closingNote?: string }
  ): Promise<ApiResponse<POSSessionPublic>> {
    return api.request<POSSessionPublic>(
      `/api/v1/businesses/${businessId}/pos/sessions/close`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },
};
