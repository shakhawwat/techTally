import { api, ApiResponse } from '../../../core/api';
import type {
  OwnerDashboardSummary,
  ProfitLossStatement,
  BalanceSheetStatement,
  CashMovementReport,
  TrialBalancePublic,
  GeneralLedgerReport,
  CustomerReceivablesReport,
  SupplierPayablesReport,
  SalesAnalyticsReport,
  PurchaseAnalyticsReport,
  InventoryAnalyticsReport,
  ReportReconciliationResult
} from '../types/reports';

export interface ReportQueryParams {
  preset?: string;
  startDate?: string;
  endDate?: string;
  asOfDate?: string;
  timezone?: string;
  accountCode?: string;
}

export const reportsApiService = {
  // 1. Executive Dashboard
  async getDashboard(businessId: string): Promise<ApiResponse<OwnerDashboardSummary>> {
    return api.request<OwnerDashboardSummary>(`/api/v1/businesses/${businessId}/reports/dashboard`);
  },

  // 2. Profit & Loss Statement
  async getProfitLoss(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<ProfitLossStatement>> {
    const qs = this.buildQueryString(params);
    return api.request<ProfitLossStatement>(`/api/v1/businesses/${businessId}/reports/profit-loss${qs}`);
  },

  // 3. Balance Sheet Statement
  async getBalanceSheet(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<BalanceSheetStatement>> {
    const qs = this.buildQueryString(params);
    return api.request<BalanceSheetStatement>(`/api/v1/businesses/${businessId}/reports/balance-sheet${qs}`);
  },

  // 4. Cash Movement Report
  async getCashFlow(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<CashMovementReport>> {
    const qs = this.buildQueryString(params);
    return api.request<CashMovementReport>(`/api/v1/businesses/${businessId}/reports/cash-flow${qs}`);
  },

  // 5. Trial Balance Verification
  async getTrialBalance(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<TrialBalancePublic>> {
    const qs = this.buildQueryString(params);
    return api.request<TrialBalancePublic>(`/api/v1/businesses/${businessId}/reports/trial-balance${qs}`);
  },

  // 6. General Ledger Account Activity
  async getGeneralLedger(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<GeneralLedgerReport>> {
    const qs = this.buildQueryString(params);
    return api.request<GeneralLedgerReport>(`/api/v1/businesses/${businessId}/reports/general-ledger${qs}`);
  },

  // 7. Customer Receivables & Aging
  async getReceivables(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<CustomerReceivablesReport>> {
    const qs = this.buildQueryString(params);
    return api.request<CustomerReceivablesReport>(`/api/v1/businesses/${businessId}/reports/receivables${qs}`);
  },

  // 8. Supplier Payables & Aging
  async getPayables(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<SupplierPayablesReport>> {
    const qs = this.buildQueryString(params);
    return api.request<SupplierPayablesReport>(`/api/v1/businesses/${businessId}/reports/payables${qs}`);
  },

  // 9. Sales Analytics
  async getSalesAnalytics(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<SalesAnalyticsReport>> {
    const qs = this.buildQueryString(params);
    return api.request<SalesAnalyticsReport>(`/api/v1/businesses/${businessId}/reports/sales${qs}`);
  },

  // 10. Purchase Analytics
  async getPurchaseAnalytics(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<PurchaseAnalyticsReport>> {
    const qs = this.buildQueryString(params);
    return api.request<PurchaseAnalyticsReport>(`/api/v1/businesses/${businessId}/reports/purchases${qs}`);
  },

  // 11. Inventory Analytics & Valuation
  async getInventoryAnalytics(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<InventoryAnalyticsReport>> {
    const qs = this.buildQueryString(params);
    return api.request<InventoryAnalyticsReport>(`/api/v1/businesses/${businessId}/reports/inventory${qs}`);
  },

  // 12. Automated 7-Check Audit Reconciliation
  async getReconciliation(
    businessId: string,
    params: ReportQueryParams = {}
  ): Promise<ApiResponse<ReportReconciliationResult>> {
    const qs = this.buildQueryString(params);
    return api.request<ReportReconciliationResult>(`/api/v1/businesses/${businessId}/reports/reconciliation${qs}`);
  },

  // Helper to build URL query string
  buildQueryString(params: ReportQueryParams): string {
    const query = new URLSearchParams();
    if (params.preset) query.set('preset', params.preset);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.asOfDate) query.set('asOfDate', params.asOfDate);
    if (params.timezone) query.set('timezone', params.timezone);
    if (params.accountCode) query.set('accountCode', params.accountCode);
    const qs = query.toString();
    return qs ? `?${qs}` : '';
  },

  // CSV Export Trigger
  async downloadCsv(path: string, filename: string): Promise<void> {
    const token = api.getAccessToken();
    const activeBusinessId = api.getActiveBusinessId();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (activeBusinessId) headers['x-business-id'] = activeBusinessId;
    
    const baseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const fullUrl = `${baseUrl}${cleanPath}`;
    
    const res = await fetch(fullUrl, { headers, credentials: 'include' });
    if (!res.ok) throw new Error('CSV download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }
};
