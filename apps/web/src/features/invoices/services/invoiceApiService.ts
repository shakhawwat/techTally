import { api, ApiResponse } from '../../../core/api';
import type {
  SalesInvoicePublic,
  PurchaseInvoicePublic,
  SalesSummaryPublic,
  PurchasesSummaryPublic,
  CreateSalesInvoiceInput,
  UpdateSalesInvoiceInput,
  CreatePurchaseInvoiceInput,
  UpdatePurchaseInvoiceInput,
  RecordCustomerInvoicePaymentInput,
  RecordSupplierInvoicePaymentInput,
} from '../types/invoice.types';

export interface InvoiceListResponse<T> {
  invoices: T[];
  total: number;
  page: number;
  limit: number;
}

export interface OutstandingInvoicesResponse {
  totalReceivablesMinor: number;
  totalPayablesMinor: number;
  outstandingSalesInvoices: SalesInvoicePublic[];
  outstandingPurchaseInvoices: PurchaseInvoicePublic[];
}

export interface RecentInvoicesResponse {
  recentSalesInvoices: SalesInvoicePublic[];
  recentPurchaseInvoices: PurchaseInvoicePublic[];
}

export const invoiceApiService = {
  // --- SALES INVOICES ---
  async getSalesSummary(businessId: string): Promise<ApiResponse<SalesSummaryPublic>> {
    return api.request<SalesSummaryPublic>(
      `/api/v1/businesses/${businessId}/sales/summary`
    );
  },

  async listSalesInvoices(
    businessId: string,
    params: {
      search?: string;
      customerPublicId?: string;
      invoiceStatus?: string;
      paymentStatus?: string;
      paymentType?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<ApiResponse<InvoiceListResponse<SalesInvoicePublic>>> {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.customerPublicId) q.set('customerPublicId', params.customerPublicId);
    if (params.invoiceStatus) q.set('invoiceStatus', params.invoiceStatus);
    if (params.paymentStatus) q.set('paymentStatus', params.paymentStatus);
    if (params.paymentType) q.set('paymentType', params.paymentType);
    if (params.page) q.set('page', params.page.toString());
    if (params.limit) q.set('limit', params.limit.toString());
    if (params.sortBy) q.set('sortBy', params.sortBy);
    if (params.sortOrder) q.set('sortOrder', params.sortOrder);

    const qs = q.toString() ? `?${q.toString()}` : '';
    return api.request<InvoiceListResponse<SalesInvoicePublic>>(
      `/api/v1/businesses/${businessId}/sales/invoices${qs}`
    );
  },

  async getSalesInvoice(
    businessId: string,
    invoiceId: string
  ): Promise<ApiResponse<SalesInvoicePublic>> {
    return api.request<SalesInvoicePublic>(
      `/api/v1/businesses/${businessId}/sales/invoices/${invoiceId}`
    );
  },

  async createSalesInvoice(
    businessId: string,
    input: CreateSalesInvoiceInput
  ): Promise<ApiResponse<SalesInvoicePublic>> {
    return api.request<SalesInvoicePublic>(
      `/api/v1/businesses/${businessId}/sales/invoices`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  async updateSalesInvoice(
    businessId: string,
    invoiceId: string,
    input: UpdateSalesInvoiceInput
  ): Promise<ApiResponse<SalesInvoicePublic>> {
    return api.request<SalesInvoicePublic>(
      `/api/v1/businesses/${businessId}/sales/invoices/${invoiceId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      }
    );
  },

  async issueSalesInvoice(
    businessId: string,
    invoiceId: string
  ): Promise<ApiResponse<SalesInvoicePublic>> {
    return api.request<SalesInvoicePublic>(
      `/api/v1/businesses/${businessId}/sales/invoices/${invoiceId}/issue`,
      {
        method: 'POST',
      }
    );
  },

  async recordCustomerPayment(
    businessId: string,
    invoiceId: string,
    input: RecordCustomerInvoicePaymentInput
  ): Promise<ApiResponse<SalesInvoicePublic>> {
    return api.request<SalesInvoicePublic>(
      `/api/v1/businesses/${businessId}/sales/invoices/${invoiceId}/payments`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  // --- PURCHASES INVOICES ---
  async getPurchasesSummary(businessId: string): Promise<ApiResponse<PurchasesSummaryPublic>> {
    return api.request<PurchasesSummaryPublic>(
      `/api/v1/businesses/${businessId}/purchases/summary`
    );
  },

  async listPurchaseInvoices(
    businessId: string,
    params: {
      search?: string;
      supplierPublicId?: string;
      invoiceStatus?: string;
      paymentStatus?: string;
      paymentType?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<ApiResponse<InvoiceListResponse<PurchaseInvoicePublic>>> {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.supplierPublicId) q.set('supplierPublicId', params.supplierPublicId);
    if (params.invoiceStatus) q.set('invoiceStatus', params.invoiceStatus);
    if (params.paymentStatus) q.set('paymentStatus', params.paymentStatus);
    if (params.paymentType) q.set('paymentType', params.paymentType);
    if (params.page) q.set('page', params.page.toString());
    if (params.limit) q.set('limit', params.limit.toString());
    if (params.sortBy) q.set('sortBy', params.sortBy);
    if (params.sortOrder) q.set('sortOrder', params.sortOrder);

    const qs = q.toString() ? `?${q.toString()}` : '';
    return api.request<InvoiceListResponse<PurchaseInvoicePublic>>(
      `/api/v1/businesses/${businessId}/purchases/invoices${qs}`
    );
  },

  async getPurchaseInvoice(
    businessId: string,
    invoiceId: string
  ): Promise<ApiResponse<PurchaseInvoicePublic>> {
    return api.request<PurchaseInvoicePublic>(
      `/api/v1/businesses/${businessId}/purchases/invoices/${invoiceId}`
    );
  },

  async createPurchaseInvoice(
    businessId: string,
    input: CreatePurchaseInvoiceInput
  ): Promise<ApiResponse<PurchaseInvoicePublic>> {
    return api.request<PurchaseInvoicePublic>(
      `/api/v1/businesses/${businessId}/purchases/invoices`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  async updatePurchaseInvoice(
    businessId: string,
    invoiceId: string,
    input: UpdatePurchaseInvoiceInput
  ): Promise<ApiResponse<PurchaseInvoicePublic>> {
    return api.request<PurchaseInvoicePublic>(
      `/api/v1/businesses/${businessId}/purchases/invoices/${invoiceId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      }
    );
  },

  async issuePurchaseInvoice(
    businessId: string,
    invoiceId: string
  ): Promise<ApiResponse<PurchaseInvoicePublic>> {
    return api.request<PurchaseInvoicePublic>(
      `/api/v1/businesses/${businessId}/purchases/invoices/${invoiceId}/issue`,
      {
        method: 'POST',
      }
    );
  },

  async recordSupplierPayment(
    businessId: string,
    invoiceId: string,
    input: RecordSupplierInvoicePaymentInput
  ): Promise<ApiResponse<PurchaseInvoicePublic>> {
    return api.request<PurchaseInvoicePublic>(
      `/api/v1/businesses/${businessId}/purchases/invoices/${invoiceId}/payments`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  // --- GENERAL INVOICES ---
  async getOutstandingInvoices(businessId: string): Promise<ApiResponse<OutstandingInvoicesResponse>> {
    return api.request<OutstandingInvoicesResponse>(
      `/api/v1/businesses/${businessId}/invoices/outstanding`
    );
  },

  async getRecentInvoices(
    businessId: string,
    limit: number = 10
  ): Promise<ApiResponse<RecentInvoicesResponse>> {
    return api.request<RecentInvoicesResponse>(
      `/api/v1/businesses/${businessId}/invoices/recent?limit=${limit}`
    );
  },
};
