import React, { useState, useEffect, useCallback } from 'react';
import { reportsApiService, ReportQueryParams } from '../services/reportsApiService';
import type {
  OwnerDashboardSummary,
  ProfitLossStatement,
  BalanceSheetStatement,
  CashMovementReport,
  TrialBalancePublic,
  CustomerReceivablesReport,
  SupplierPayablesReport,
  ReportReconciliationResult,
} from '../types/reports';

interface ReportsDashboardProps {
  businessId: string;
  isBengali?: boolean;
}

type ReportTab =
  | 'overview'
  | 'profit-loss'
  | 'balance-sheet'
  | 'cash-flow'
  | 'aging'
  | 'trial-balance'
  | 'reconciliation';

const PRESET_OPTIONS = [
  { id: 'THIS_MONTH', bn: 'এই মাস', en: 'This Month' },
  { id: 'TODAY', bn: 'আজ', en: 'Today' },
  { id: 'THIS_WEEK', bn: 'এই সপ্তাহ', en: 'This Week' },
  { id: 'THIS_YEAR', bn: 'এই বছর', en: 'This Year' },
  { id: 'ALL_TIME', bn: 'সর্বকাল', en: 'All Time' },
];

export const ReportsDashboard: React.FC<ReportsDashboardProps> = ({
  businessId,
  isBengali = true,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [preset, setPreset] = useState<string>('THIS_MONTH');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Report state data
  const [dashboard, setDashboard] = useState<OwnerDashboardSummary | null>(null);
  const [profitLoss, setProfitLoss] = useState<ProfitLossStatement | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheetStatement | null>(null);
  const [cashFlow, setCashFlow] = useState<CashMovementReport | null>(null);
  const [trialBalance, setTrialBalance] = useState<TrialBalancePublic | null>(null);
  const [receivables, setReceivables] = useState<CustomerReceivablesReport | null>(null);
  const [payables, setPayables] = useState<SupplierPayablesReport | null>(null);
  const [reconciliation, setReconciliation] = useState<ReportReconciliationResult | null>(null);

  const formatTk = (poisha: number = 0) => {
    const isNegative = poisha < 0;
    const absPoisha = Math.abs(poisha);
    const formatted = (absPoisha / 100).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${isNegative ? '-' : ''}৳${formatted}`;
  };

  const loadReportData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    const queryParams: ReportQueryParams = { preset };

    try {
      // Primary: Always fetch Dashboard summary and Reconciliation for Executive pulse
      const [dashRes, reconRes] = await Promise.all([
        reportsApiService.getDashboard(businessId),
        reportsApiService.getReconciliation(businessId, queryParams),
      ]);

      if (dashRes.success && dashRes.data) {
        setDashboard(dashRes.data);
      }
      if (reconRes.success && reconRes.data) {
        setReconciliation(reconRes.data);
      }

      // Tab-specific lazy fetching
      if (activeTab === 'profit-loss' || activeTab === 'overview') {
        const plRes = await reportsApiService.getProfitLoss(businessId, queryParams);
        if (plRes.success && plRes.data) setProfitLoss(plRes.data);
      }
      if (activeTab === 'balance-sheet' || activeTab === 'overview') {
        const bsRes = await reportsApiService.getBalanceSheet(businessId, queryParams);
        if (bsRes.success && bsRes.data) setBalanceSheet(bsRes.data);
      }
      if (activeTab === 'cash-flow' || activeTab === 'overview') {
        const cfRes = await reportsApiService.getCashFlow(businessId, queryParams);
        if (cfRes.success && cfRes.data) setCashFlow(cfRes.data);
      }
      if (activeTab === 'aging') {
        const [recRes, payRes] = await Promise.all([
          reportsApiService.getReceivables(businessId, queryParams),
          reportsApiService.getPayables(businessId, queryParams),
        ]);
        if (recRes.success && recRes.data) setReceivables(recRes.data);
        if (payRes.success && payRes.data) setPayables(payRes.data);
      }
      if (activeTab === 'trial-balance') {
        const tbRes = await reportsApiService.getTrialBalance(businessId, queryParams);
        if (tbRes.success && tbRes.data) setTrialBalance(tbRes.data);
      }
    } catch (err: any) {
      setError(err?.message || (isBengali ? 'রিপোর্ট লোড করতে ব্যর্থ হয়েছে' : 'Failed to load report data'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, preset, activeTab, isBengali]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  const handleDownloadCsv = async (endpoint: string, filename: string) => {
    try {
      const qs = reportsApiService.buildQueryString({ preset });
      await reportsApiService.downloadCsv(`/api/v1/businesses/${businessId}/reports/${endpoint}/csv${qs}`, filename);
    } catch (err: any) {
      alert(isBengali ? 'সিএসভি ডাউনলোড ব্যর্থ হয়েছে' : 'CSV download failed');
    }
  };

  const metrics = dashboard?.metrics;
  const isAllReconciled = reconciliation?.overallStatus === 'BALANCED';

  // Derived Net Worth = Inventory + Cash + Receivables - Payables
  const netWorthMinor = metrics
    ? metrics.inventoryValuationMinor +
      metrics.cashBalanceMinor +
      metrics.receivablesDueMinor -
      metrics.payablesDueMinor
    : 0;

  return (
    <div
      style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '0 16px 40px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
      data-testid="reports-dashboard"
    >
      {/* Top Header & Period Selector */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          padding: '20px 24px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>📊</span>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {isBengali ? 'ব্যবসার আর্থিক রিপোর্ট ও বিশ্লেষণ' : 'Financial Reports & Business Analytics'}
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.875rem', color: '#64748B' }}>
            {isBengali
              ? 'ডাবল-এন্ট্রি হিসাব ও রিয়েল-টাইম অডিট ট্রেইল দ্বারা যাচাইকৃত'
              : 'Verified by Double-Entry General Ledger & Real-Time Audit Trail'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Preset Buttons */}
          <div
            style={{
              display: 'flex',
              backgroundColor: '#F1F5F9',
              borderRadius: '10px',
              padding: '4px',
              gap: '4px',
            }}
          >
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreset(opt.id)}
                style={{
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.8125rem',
                  fontWeight: preset === opt.id ? 700 : 500,
                  cursor: 'pointer',
                  backgroundColor: preset === opt.id ? '#16C2FF' : 'transparent',
                  color: preset === opt.id ? '#FFFFFF' : '#475569',
                  transition: 'all 0.15s ease',
                }}
              >
                {isBengali ? opt.bn : opt.en}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => loadReportData(true)}
            disabled={refreshing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#334155',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: refreshing ? 'not-allowed' : 'pointer',
            }}
          >
            <span>🔄</span>
            <span>{refreshing ? (isBengali ? 'লোড হচ্ছে...' : 'Refreshing...') : isBengali ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 7-Check Audit Reconciliation Status Banner */}
      <div
        data-testid="reconciliation-banner"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '14px 20px',
          borderRadius: '12px',
          border: isAllReconciled ? '1px solid #86EFAC' : '1px solid #FCA5A5',
          backgroundColor: isAllReconciled ? '#F0FDF4' : '#FEF2F2',
          color: isAllReconciled ? '#166534' : '#991B1B',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '20px' }}>{isAllReconciled ? '🛡️' : '⚠️'}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>
              {isAllReconciled
                ? isBengali
                  ? '৭টি আর্থিক হিসাব নিরীক্ষা সফল (সম্পূর্ণ সংগতিপূর্ণ)'
                  : 'All 7 Financial Integrity Checks Passed (100% Balanced)'
                : isBengali
                ? 'আর্থিক অসঙ্গতি সনাক্ত হয়েছে (যাচাই প্রয়োজন)'
                : 'Discrepancy Detected in Financial Records'}
            </div>
            <div style={{ fontSize: '0.75rem', color: isAllReconciled ? '#15803D' : '#B91C1C' }}>
              {isBengali
                ? 'ট্রায়াল ব্যালেন্স, ব্যালেন্স শিট, ক্যাশবাক্স, খাতা দেনা-পাওনা ও স্টক মূল্য সমতা পরীক্ষা'
                : 'Trial Balance, Balance Sheet, Cashbox, Accounts Receivable/Payable & Inventory GL'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reconciliation')}
          style={{
            padding: '6px 12px',
            borderRadius: '6px',
            border: isAllReconciled ? '1px solid #86EFAC' : '1px solid #FCA5A5',
            backgroundColor: '#FFFFFF',
            color: isAllReconciled ? '#166534' : '#991B1B',
            fontWeight: 700,
            fontSize: '0.8125rem',
            cursor: 'pointer',
          }}
        >
          {isBengali ? 'বিস্তারিত নিরীক্ষা দেখুন' : 'View Audit Details'}
        </button>
      </div>

      {/* Navigation Sub-Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '2px solid #E2E8F0',
          paddingBottom: '2px',
          overflowX: 'auto',
        }}
      >
        {[
          { id: 'overview', bn: 'সারসংক্ষেপ', en: 'Overview', icon: '📈' },
          { id: 'profit-loss', bn: 'লাভ ও ক্ষতি (P&L)', en: 'Profit & Loss', icon: '⚖️' },
          { id: 'balance-sheet', bn: 'ব্যালেন্স শিট', en: 'Balance Sheet', icon: '🏛️' },
          { id: 'cash-flow', bn: 'নগদ প্রবাহ', en: 'Cash Flow', icon: '💵' },
          { id: 'aging', bn: 'বকেয়া ও দেনা বিশ্লেষণ', en: 'Due & Aging', icon: '⏳' },
          { id: 'trial-balance', bn: 'রেওয়ামিল / ট্রায়াল ব্যালেন্স', en: 'Trial Balance', icon: '📋' },
          { id: 'reconciliation', bn: 'হিসাব নিরীক্ষা (৭-চেক)', en: 'Audit Integrity', icon: '🛡️' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as ReportTab)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              border: 'none',
              background: 'none',
              borderBottom: activeTab === tab.id ? '3px solid #16C2FF' : '3px solid transparent',
              color: activeTab === tab.id ? '#16C2FF' : '#64748B',
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: '0.9375rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <span>{tab.icon}</span>
            <span>{isBengali ? tab.bn : tab.en}</span>
          </button>
        ))}
      </div>

      {/* Loading & Error States */}
      {loading && !dashboard && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⏳</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>
            {isBengali ? 'রিপোর্ট গণনা করা হচ্ছে...' : 'Computing authoritative financial reports...'}
          </div>
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '16px 20px',
            borderRadius: '12px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #F87171',
            color: '#991B1B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <strong>{isBengali ? 'ত্রুটি:' : 'Error:'}</strong> {error}
          </div>
          <button
            type="button"
            onClick={() => loadReportData()}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #DC2626',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'পুনরায় চেষ্টা' : 'Retry'}
          </button>
        </div>
      )}

      {/* 1. EXECUTIVE OVERVIEW (12 KPI CARDS) */}
      {activeTab === 'overview' && metrics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: '16px',
            }}
          >
            {/* 1. Revenue */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'মোট রাজস্ব / বিক্রি' : 'Total Revenue'}</div>
              <div style={{ ...kpiValueStyle, color: '#0F172A' }}>{formatTk(metrics.totalRevenueMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'বিক্রি ও সেবার আয়' : 'Sales and service turnover'}</div>
            </div>

            {/* 2. COGS (Expenses / Cost) */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'বিক্রিত পণ্যের ব্যয় (COGS)' : 'Cost of Goods Sold'}</div>
              <div style={{ ...kpiValueStyle, color: '#64748B' }}>
                {formatTk(profitLoss?.costOfGoodsSold.totalCogsMinor || 0)}
              </div>
              <div style={kpiSubtextStyle}>{isBengali ? 'ইনভেন্টরি খরচ' : 'Inventory acquisition cost'}</div>
            </div>

            {/* 3. Gross Profit */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'মোট লাভ (Gross Profit)' : 'Gross Profit'}</div>
              <div style={{ ...kpiValueStyle, color: metrics.grossProfitMinor >= 0 ? '#16A34A' : '#DC2626' }}>
                {formatTk(metrics.grossProfitMinor)}
              </div>
              <div style={kpiSubtextStyle}>{isBengali ? 'রাজস্ব - বিক্রিত পণ্যের ব্যয়' : 'Revenue - COGS'}</div>
            </div>

            {/* 4. Operating Expenses */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'পরিচালন ব্যয় (Expenses)' : 'Operating Expenses'}</div>
              <div style={{ ...kpiValueStyle, color: '#DC2626' }}>{formatTk(metrics.totalExpensesMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'দোকান ভাড়া, বেতন ও খরচ' : 'Rent, utility & general'}</div>
            </div>

            {/* 5. Net Profit */}
            <div style={{ ...kpiCardStyle, border: '2px solid #16C2FF', backgroundColor: '#F0F9FF' }}>
              <div style={{ ...kpiLabelStyle, color: '#0369A1' }}>{isBengali ? 'নিট মুনাফা (Net Profit)' : 'Net Profit'}</div>
              <div style={{ ...kpiValueStyle, color: metrics.netProfitMinor >= 0 ? '#0284C7' : '#DC2626' }}>
                {formatTk(metrics.netProfitMinor)}
              </div>
              <div style={kpiSubtextStyle}>{isBengali ? 'সকল খরচ বাদে প্রকৃত লাভ' : 'After all expenses'}</div>
            </div>

            {/* 6. Cash in Hand */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'হাতে নগদ টাকা (Cash)' : 'Cash in Hand'}</div>
              <div style={{ ...kpiValueStyle, color: '#0F172A' }}>{formatTk(metrics.cashBalanceMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'ক্যাশবাক্স ও ড্রয়ার ব্যালেন্স' : 'Drawer & cashbox funds'}</div>
            </div>

            {/* 7. Receivables */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'গ্রাহকদের কাছে পাওনা (Due)' : 'Accounts Receivable'}</div>
              <div style={{ ...kpiValueStyle, color: '#D97706' }}>{formatTk(metrics.receivablesDueMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'কাস্টমার ডিজিটাল খাতা' : 'Customer digital khata'}</div>
            </div>

            {/* 8. Payables */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'মহাজন/সাপ্লায়ার দেনা' : 'Accounts Payable'}</div>
              <div style={{ ...kpiValueStyle, color: '#DC2626' }}>{formatTk(metrics.payablesDueMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'সাপ্লায়ার খাতা বাকি' : 'Supplier khata credit'}</div>
            </div>

            {/* 9. Inventory Valuation */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'মজুত পণ্যের মূল্য (Stock)' : 'Inventory Valuation'}</div>
              <div style={{ ...kpiValueStyle, color: '#0F172A' }}>{formatTk(metrics.inventoryValuationMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'ক্রয়মূল্যে মোট স্টক সম্পদ' : 'At purchase cost'}</div>
            </div>

            {/* 10. Net Worth / Equity */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'ব্যবসায়ের নিট সম্পদ (Equity)' : 'Net Worth / Equity'}</div>
              <div style={{ ...kpiValueStyle, color: '#16A34A' }}>{formatTk(netWorthMinor)}</div>
              <div style={kpiSubtextStyle}>{isBengali ? 'মোট সম্পদ - মোট দায়' : 'Total Assets - Total Liabilities'}</div>
            </div>

            {/* 11. Today's Sales Count & Volume */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'আজকের বিক্রি ভলিউম' : "Today's Sales Volume"}</div>
              <div style={{ ...kpiValueStyle, color: '#0F172A' }}>{formatTk(metrics.todaySalesMinor)}</div>
              <div style={kpiSubtextStyle}>
                {isBengali ? `মোট ইনভয়েস: ${metrics.todaySalesCount} টি` : `Total Invoices: ${metrics.todaySalesCount}`}
              </div>
            </div>

            {/* 12. Low Stock Items */}
            <div style={kpiCardStyle}>
              <div style={kpiLabelStyle}>{isBengali ? 'কম মজুত পণ্য (Low Stock)' : 'Low Stock Items'}</div>
              <div style={{ ...kpiValueStyle, color: (dashboard?.lowStockAlerts?.length || 0) > 0 ? '#EA580C' : '#16A34A' }}>
                {dashboard?.lowStockAlerts?.length || 0}
              </div>
              <div style={kpiSubtextStyle}>{isBengali ? 'পুনরায় ক্রয়ের পরামর্শ' : 'Items needing re-order'}</div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PROFIT & LOSS STATEMENT */}
      {activeTab === 'profit-loss' && (
        <div style={sectionCardStyle}>
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                {isBengali ? 'লাভ ও ক্ষতি হিসাব বিবরণী (Profit & Loss Statement)' : 'Profit & Loss Statement'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                {profitLoss?.period?.startDate ? `${new Date(profitLoss.period.startDate).toLocaleDateString()} — ${new Date(profitLoss.period.endDate).toLocaleDateString()}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadCsv('profit-loss', `profit_loss_${preset.toLowerCase()}.csv`)}
              style={downloadButtonStyle}
            >
              <span>📥</span>
              <span>{isBengali ? 'CSV ডাউনলোড' : 'Download CSV'}</span>
            </button>
          </div>

          {profitLoss && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Revenue Section */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                  {isBengali ? '১. রাজস্ব ও আয় (Revenue)' : '1. Operating Revenue'}
                </h3>
                <table style={tableStyle}>
                  <thead>
                    <tr style={tableHeaderRowStyle}>
                      <th style={tableThStyle}>{isBengali ? 'খাত / অ্যাকাউন্ট' : 'Account'}</th>
                      <th style={tableThStyle}>{isBengali ? 'কোড' : 'Code'}</th>
                      <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'পরিমাণ' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profitLoss.revenue.accounts.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#F8FAFC', fontWeight: 700 }}>
                      <td colSpan={2} style={tableTdStyle}>{isBengali ? 'মোট রাজস্ব (Total Revenue)' : 'Total Revenue'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#0F172A' }}>{formatTk(profitLoss.revenue.totalRevenueMinor)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* COGS Section */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                  {isBengali ? '২. বিক্রিত পণ্যের প্রত্যক্ষ ব্যয় (Cost of Goods Sold)' : '2. Cost of Goods Sold (COGS)'}
                </h3>
                <table style={tableStyle}>
                  <tbody>
                    {profitLoss.costOfGoodsSold.accounts.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#F8FAFC', fontWeight: 700 }}>
                      <td colSpan={2} style={tableTdStyle}>{isBengali ? 'মোট বিক্রিত ব্যয় (Total COGS)' : 'Total COGS'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#DC2626' }}>{formatTk(profitLoss.costOfGoodsSold.totalCogsMinor)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Gross Profit Summary Row */}
              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: '10px',
                  backgroundColor: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.125rem', color: '#166534' }}>
                    {isBengali ? 'মোট লাভ (Gross Profit)' : 'Gross Profit'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#15803D' }}>
                    {isBengali ? 'রাজস্ব - বিক্রিত পণ্যের ব্যয়' : 'Operating Turnover minus Cost of Goods'}
                  </div>
                </div>
                <div style={{ fontSize: '1.375rem', fontWeight: 800, color: '#166534' }}>
                  {formatTk(profitLoss.grossProfitMinor)}
                </div>
              </div>

              {/* Operating Expenses Section */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                  {isBengali ? '৩. পরিচালন ও অন্যান্য খরচ (Operating Expenses)' : '3. Operating Expenses'}
                </h3>
                <table style={tableStyle}>
                  <tbody>
                    {profitLoss.operatingExpenses.accounts.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#F8FAFC', fontWeight: 700 }}>
                      <td colSpan={2} style={tableTdStyle}>{isBengali ? 'মোট পরিচালন খরচ (Total Operating Expenses)' : 'Total Expenses'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#DC2626' }}>{formatTk(profitLoss.operatingExpenses.totalExpensesMinor)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Net Profit Summary Row */}
              <div
                style={{
                  padding: '20px 24px',
                  borderRadius: '12px',
                  backgroundColor: profitLoss.netProfitMinor >= 0 ? '#E0F2FE' : '#FEE2E2',
                  border: profitLoss.netProfitMinor >= 0 ? '2px solid #38BDF8' : '2px solid #F87171',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.25rem', color: profitLoss.netProfitMinor >= 0 ? '#0369A1' : '#991B1B' }}>
                    {isBengali ? 'চূড়ান্ত নিট মুনাফা (Net Profit / Loss)' : 'Net Profit / Loss for Period'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: profitLoss.netProfitMinor >= 0 ? '#0284C7' : '#B91C1C' }}>
                    {isBengali ? 'সকল খরচ বাদে প্রকৃত লাভ বা ক্ষতি' : 'Net operating income minus all overhead expenses'}
                  </div>
                </div>
                <div style={{ fontSize: '1.625rem', fontWeight: 800, color: profitLoss.netProfitMinor >= 0 ? '#0284C7' : '#DC2626' }}>
                  {formatTk(profitLoss.netProfitMinor)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. BALANCE SHEET STATEMENT */}
      {activeTab === 'balance-sheet' && (
        <div style={sectionCardStyle}>
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                {isBengali ? 'ব্যালেন্স শিট / উদ্বৃত্তপত্র (Balance Sheet)' : 'Balance Sheet Statement'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                {balanceSheet?.asOfDate ? `${isBengali ? 'তারিখ পর্যন্ত:' : 'As of:'} ${new Date(balanceSheet.asOfDate).toLocaleString()}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadCsv('balance-sheet', `balance_sheet_${new Date().toISOString().slice(0, 10)}.csv`)}
              style={downloadButtonStyle}
            >
              <span>📥</span>
              <span>{isBengali ? 'CSV ডাউনলোড' : 'Download CSV'}</span>
            </button>
          </div>

          {balanceSheet && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Assets Section */}
              <div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                  {isBengali ? '১. মোট সম্পদ (Assets)' : '1. Assets'}
                </h3>
                <table style={tableStyle}>
                  <thead>
                    <tr style={tableHeaderRowStyle}>
                      <th style={tableThStyle}>{isBengali ? 'সম্পদ হিসাব' : 'Asset Account'}</th>
                      <th style={tableThStyle}>{isBengali ? 'কোড' : 'Code'}</th>
                      <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'মূল্য' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balanceSheet.assets.currentAssets.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    {balanceSheet.assets.nonCurrentAssets.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#F0FDF4', fontWeight: 800 }}>
                      <td colSpan={2} style={tableTdStyle}>{isBengali ? 'মোট সম্পদ (Total Assets)' : 'Total Assets'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#16A34A', fontSize: '1.125rem' }}>
                        {formatTk(balanceSheet.assets.totalAssetsMinor)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Liabilities Section */}
              <div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                  {isBengali ? '২. মোট দায় (Liabilities)' : '2. Liabilities'}
                </h3>
                <table style={tableStyle}>
                  <tbody>
                    {balanceSheet.liabilities.currentLiabilities.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    {balanceSheet.liabilities.nonCurrentLiabilities.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#FEF2F2', fontWeight: 800 }}>
                      <td colSpan={2} style={tableTdStyle}>{isBengali ? 'মোট দায় (Total Liabilities)' : 'Total Liabilities'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#DC2626', fontSize: '1.125rem' }}>
                        {formatTk(balanceSheet.liabilities.totalLiabilitiesMinor)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Equity Section */}
              <div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                  {isBengali ? '৩. মালিকানা স্বত্ব ও মূলধন (Equity)' : '3. Equity'}
                </h3>
                <table style={tableStyle}>
                  <tbody>
                    {balanceSheet.equity.contributedCapital.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    {balanceSheet.equity.retainedEarnings.map((l) => (
                      <tr key={l.accountCode} style={tableRowStyle}>
                        <td style={tableTdStyle}>{l.accountName}</td>
                        <td style={tableTdStyle}>{l.accountCode}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(l.amountMinor)}</td>
                      </tr>
                    ))}
                    <tr style={tableRowStyle}>
                      <td style={tableTdStyle}>{isBengali ? 'চলতি সময়ের নিট লাভ (Current Period Earnings)' : 'Current Period Net Income'}</td>
                      <td style={tableTdStyle}>P&L</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>{formatTk(balanceSheet.equity.currentPeriodEarningsMinor)}</td>
                    </tr>
                    <tr style={{ backgroundColor: '#F8FAFC', fontWeight: 800 }}>
                      <td colSpan={2} style={tableTdStyle}>{isBengali ? 'মোট মালিকানা স্বত্ব (Total Equity)' : 'Total Equity'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#0F172A', fontSize: '1.125rem' }}>
                        {formatTk(balanceSheet.equity.totalEquityMinor)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Accounting Equation Check Banner */}
              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: '12px',
                  backgroundColor: balanceSheet.isBalanced ? '#F0FDF4' : '#FEF2F2',
                  border: balanceSheet.isBalanced ? '2px solid #86EFAC' : '2px solid #F87171',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.125rem', color: balanceSheet.isBalanced ? '#166534' : '#991B1B' }}>
                    {balanceSheet.isBalanced
                      ? isBengali
                        ? 'আর্থিক সমীকরণ সঠিক: সম্পদ = দায় + মালিকানা স্বত্ব'
                        : 'Balanced: Assets = Liabilities + Equity'
                      : isBengali
                      ? 'অসমতা সনাক্ত হয়েছে'
                      : 'Equation Out of Balance'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: balanceSheet.isBalanced ? '#15803D' : '#B91C1C' }}>
                    {isBengali
                      ? `দায় ও মালিকানা স্বত্ব যোগফল: ${formatTk(balanceSheet.totalLiabilitiesAndEquityMinor)}`
                      : `Total Liabilities & Equity: ${formatTk(balanceSheet.totalLiabilitiesAndEquityMinor)}`}
                  </div>
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.25rem', color: balanceSheet.isBalanced ? '#166534' : '#DC2626' }}>
                  {balanceSheet.isBalanced ? '✓ ১০০% সমতা' : 'Discrepancy'}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. CASH FLOW REPORT */}
      {activeTab === 'cash-flow' && (
        <div style={sectionCardStyle}>
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                {isBengali ? 'নগদ প্রবাহ বিবরণী (Cash Flow / Movement)' : 'Cash Movement Statement'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                {cashFlow?.period?.startDate ? `${new Date(cashFlow.period.startDate).toLocaleDateString()} — ${new Date(cashFlow.period.endDate).toLocaleDateString()}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadCsv('cash-flow', `cash_flow_${preset.toLowerCase()}.csv`)}
              style={downloadButtonStyle}
            >
              <span>📥</span>
              <span>{isBengali ? 'CSV ডাউনলোড' : 'Download CSV'}</span>
            </button>
          </div>

          {cashFlow && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Opening Cash Card */}
              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0F172A' }}>
                    {isBengali ? 'শুরুর প্রারম্ভিক নগদ (Opening Cash Balance)' : 'Opening Cash Balance'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {isBengali ? 'পিরিয়ডের শুরুর পূর্বমুহূর্তের নগদ উদ্বৃত্ত' : 'Prior to period start'}
                  </div>
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                  {formatTk(cashFlow.openingCashMinor)}
                </div>
              </div>

              {/* Inflows Section */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#16A34A', marginBottom: '8px' }}>
                  {isBengali ? 'নগদ অন্তর্প্রবাহ (Inflows)' : 'Cash Inflows'}
                </h3>
                <table style={tableStyle}>
                  <thead>
                    <tr style={tableHeaderRowStyle}>
                      <th style={tableThStyle}>{isBengali ? 'খাত' : 'Category'}</th>
                      <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'পরিমাণ' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cashFlow.inflows.categories.map((c) => (
                      <tr key={c.category} style={tableRowStyle}>
                        <td style={tableTdStyle}>{c.category}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600, color: '#16A34A' }}>
                          {formatTk(c.amountMinor)}
                        </td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#F0FDF4', fontWeight: 700 }}>
                      <td style={tableTdStyle}>{isBengali ? 'মোট নগদ আয় (Total Inflows)' : 'Total Inflows'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#16A34A' }}>
                        {formatTk(cashFlow.inflows.totalInflowMinor)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Outflows Section */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#DC2626', marginBottom: '8px' }}>
                  {isBengali ? 'নগদ বহিঃপ্রবাহ (Outflows)' : 'Cash Outflows'}
                </h3>
                <table style={tableStyle}>
                  <thead>
                    <tr style={tableHeaderRowStyle}>
                      <th style={tableThStyle}>{isBengali ? 'খাত' : 'Category'}</th>
                      <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'পরিমাণ' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cashFlow.outflows.categories.map((c) => (
                      <tr key={c.category} style={tableRowStyle}>
                        <td style={tableTdStyle}>{c.category}</td>
                        <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600, color: '#DC2626' }}>
                          {formatTk(c.amountMinor)}
                        </td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#FEF2F2', fontWeight: 700 }}>
                      <td style={tableTdStyle}>{isBengali ? 'মোট নগদ পরিশোধ (Total Outflows)' : 'Total Outflows'}</td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', color: '#DC2626' }}>
                        {formatTk(cashFlow.outflows.totalOutflowMinor)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Net Movement & Ending Cash */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                }}
              >
                <div
                  style={{
                    padding: '20px',
                    borderRadius: '12px',
                    backgroundColor: cashFlow.netCashMovementMinor >= 0 ? '#F0FDF4' : '#FEF2F2',
                    border: '1px solid #CBD5E1',
                  }}
                >
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>
                    {isBengali ? 'নিট নগদ বৃদ্ধি / হ্রাস (Net Movement)' : 'Net Cash Movement'}
                  </div>
                  <div
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 800,
                      color: cashFlow.netCashMovementMinor >= 0 ? '#16A34A' : '#DC2626',
                      marginTop: '4px',
                    }}
                  >
                    {formatTk(cashFlow.netCashMovementMinor)}
                  </div>
                </div>

                <div
                  style={{
                    padding: '20px',
                    borderRadius: '12px',
                    backgroundColor: '#F0F9FF',
                    border: '2px solid #16C2FF',
                  }}
                >
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0369A1' }}>
                    {isBengali ? 'সমাপনী নগদ ব্যালেন্স (Ending Cash)' : 'Ending Cash in Drawer'}
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0284C7', marginTop: '4px' }}>
                    {formatTk(cashFlow.closingCashMinor)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#0369A1', marginTop: '4px' }}>
                    {cashFlow.reconciliation.isReconciled
                      ? isBengali
                        ? '✓ ক্যাশবাক্স ও জিএল ১০০০ লেজারের সাথে সম্পূর্ণ মিলেছে'
                        : 'Reconciled with General Ledger Cash (1000)'
                      : isBengali
                      ? 'অসঙ্গতি সনাক্ত'
                      : 'Variance Detected'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. DUE & AGING REPORT */}
      {activeTab === 'aging' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Customer Receivables Aging */}
          <div style={sectionCardStyle}>
            <div style={sectionHeaderStyle}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  {isBengali ? 'গ্রাহকদের বকেয়া বিশ্লেষণ (Customer Receivables Aging)' : 'Customer Receivables Aging'}
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                  {receivables ? `${isBengali ? 'মোট গ্রাহক বাকি:' : 'Total Due:'} ${formatTk(receivables.totalReceivableMinor)}` : ''}
                </p>
              </div>
            </div>

            {receivables && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Aging Summary Badges */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                  <div style={agingBadgeStyle}>
                    <div style={agingBadgeLabelStyle}>{isBengali ? 'চলতি (Current)' : 'Current'}</div>
                    <div style={agingBadgeValStyle}>{formatTk(receivables.summaryAging.currentMinor)}</div>
                  </div>
                  <div style={agingBadgeStyle}>
                    <div style={agingBadgeLabelStyle}>1 - 30 {isBengali ? 'দিন' : 'Days'}</div>
                    <div style={agingBadgeValStyle}>{formatTk(receivables.summaryAging.days1To30Minor)}</div>
                  </div>
                  <div style={agingBadgeStyle}>
                    <div style={agingBadgeLabelStyle}>31 - 60 {isBengali ? 'দিন' : 'Days'}</div>
                    <div style={agingBadgeValStyle}>{formatTk(receivables.summaryAging.days31To60Minor)}</div>
                  </div>
                  <div style={agingBadgeStyle}>
                    <div style={agingBadgeLabelStyle}>61 - 90 {isBengali ? 'দিন' : 'Days'}</div>
                    <div style={agingBadgeValStyle}>{formatTk(receivables.summaryAging.days61To90Minor)}</div>
                  </div>
                  <div style={{ ...agingBadgeStyle, backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5' }}>
                    <div style={{ ...agingBadgeLabelStyle, color: '#DC2626' }}>90+ {isBengali ? 'দিন (পুরোনো)' : 'Days (Overdue)'}</div>
                    <div style={{ ...agingBadgeValStyle, color: '#DC2626' }}>{formatTk(receivables.summaryAging.days90PlusMinor)}</div>
                  </div>
                </div>

                {/* Top Debtor Customers */}
                <table style={tableStyle}>
                  <thead>
                    <tr style={tableHeaderRowStyle}>
                      <th style={tableThStyle}>{isBengali ? 'গ্রাহকের নাম' : 'Customer Name'}</th>
                      <th style={tableThStyle}>{isBengali ? 'মোবাইল' : 'Phone'}</th>
                      <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'বকেয়া টাকা' : 'Due Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receivables.customers.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ ...tableTdStyle, textAlign: 'center', color: '#64748B' }}>
                          {isBengali ? 'কোনো গ্রাহকের বকেয়া নেই' : 'No receivables found'}
                        </td>
                      </tr>
                    ) : (
                      receivables.customers.map((c) => (
                        <tr key={c.contactId} style={tableRowStyle}>
                          <td style={{ ...tableTdStyle, fontWeight: 600 }}>{c.displayName}</td>
                          <td style={tableTdStyle}>{c.phone || '-'}</td>
                          <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 700, color: '#D97706' }}>
                            {formatTk(c.receivableDueMinor)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Supplier Payables Aging */}
          <div style={sectionCardStyle}>
            <div style={sectionHeaderStyle}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  {isBengali ? 'মহাজন/সাপ্লায়ার দেনা বিশ্লেষণ (Supplier Payables Aging)' : 'Supplier Payables Aging'}
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                  {payables ? `${isBengali ? 'মোট দেনা:' : 'Total Payable:'} ${formatTk(payables.totalPayableMinor)}` : ''}
                </p>
              </div>
            </div>

            {payables && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <table style={tableStyle}>
                  <thead>
                    <tr style={tableHeaderRowStyle}>
                      <th style={tableThStyle}>{isBengali ? 'সাপ্লায়ার / মহাজন' : 'Supplier Name'}</th>
                      <th style={tableThStyle}>{isBengali ? 'মোবাইল' : 'Phone'}</th>
                      <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'দেনার পরিমাণ' : 'Payable Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payables.suppliers.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ ...tableTdStyle, textAlign: 'center', color: '#64748B' }}>
                          {isBengali ? 'কোনো সাপ্লায়ারের দেনা নেই' : 'No payables found'}
                        </td>
                      </tr>
                    ) : (
                      payables.suppliers.map((s) => (
                        <tr key={s.contactId} style={tableRowStyle}>
                          <td style={{ ...tableTdStyle, fontWeight: 600 }}>{s.displayName}</td>
                          <td style={tableTdStyle}>{s.phone || '-'}</td>
                          <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 700, color: '#DC2626' }}>
                            {formatTk(s.payableDueMinor)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. TRIAL BALANCE */}
      {activeTab === 'trial-balance' && (
        <div style={sectionCardStyle}>
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                {isBengali ? 'রেওয়ামিল / ট্রায়াল ব্যালেন্স (Trial Balance)' : 'Double-Entry Trial Balance'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                {trialBalance?.asOfDate ? `${isBengali ? 'তারিখ:' : 'As of:'} ${new Date(trialBalance.asOfDate).toLocaleString()}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadCsv('trial-balance', `trial_balance_${new Date().toISOString().slice(0, 10)}.csv`)}
              style={downloadButtonStyle}
            >
              <span>📥</span>
              <span>{isBengali ? 'CSV ডাউনলোড' : 'Download CSV'}</span>
            </button>
          </div>

          {trialBalance && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={tableHeaderRowStyle}>
                    <th style={tableThStyle}>{isBengali ? 'কোড' : 'Code'}</th>
                    <th style={tableThStyle}>{isBengali ? 'হিসাবের নাম' : 'Account Name'}</th>
                    <th style={tableThStyle}>{isBengali ? 'ধরন' : 'Type'}</th>
                    <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'ডেবিট (Debit)' : 'Debit'}</th>
                    <th style={{ ...tableThStyle, textAlign: 'right' }}>{isBengali ? 'ক্রেডিট (Credit)' : 'Credit'}</th>
                  </tr>
                </thead>
                <tbody>
                  {trialBalance.entries.map((acc) => (
                    <tr key={acc.accountCode} style={tableRowStyle}>
                      <td style={{ ...tableTdStyle, fontWeight: 700 }}>{acc.accountCode}</td>
                      <td style={tableTdStyle}>{acc.accountName}</td>
                      <td style={tableTdStyle}>
                        <span style={typePillStyle(acc.accountType)}>{acc.accountType}</span>
                      </td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>
                        {acc.debitBalance > 0 ? formatTk(acc.debitBalance) : '-'}
                      </td>
                      <td style={{ ...tableTdStyle, textAlign: 'right', fontWeight: 600 }}>
                        {acc.creditBalance > 0 ? formatTk(acc.creditBalance) : '-'}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: '#F8FAFC', fontWeight: 800 }}>
                    <td colSpan={3} style={tableTdStyle}>{isBengali ? 'সর্বমোট (Grand Total)' : 'Grand Total'}</td>
                    <td style={{ ...tableTdStyle, textAlign: 'right', color: '#0F172A', fontSize: '1.0625rem' }}>
                      {formatTk(trialBalance.totalDebit)}
                    </td>
                    <td style={{ ...tableTdStyle, textAlign: 'right', color: '#0F172A', fontSize: '1.0625rem' }}>
                      {formatTk(trialBalance.totalCredit)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: '10px',
                  backgroundColor: trialBalance.isBalanced ? '#F0FDF4' : '#FEF2F2',
                  border: trialBalance.isBalanced ? '1px solid #86EFAC' : '1px solid #F87171',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontWeight: 700, color: trialBalance.isBalanced ? '#166534' : '#991B1B' }}>
                  {trialBalance.isBalanced
                    ? isBengali
                      ? '✓ ডেবিট ও ক্রেডিট সমান — ট্রায়াল ব্যালেন্স ১০০% নিখুঁত'
                      : 'Trial Balance is perfectly balanced (Total Debits = Total Credits)'
                    : isBengali
                    ? `অসমতা রয়েছে: ${formatTk(Math.abs(trialBalance.totalDebit - trialBalance.totalCredit))}`
                    : 'Discrepancy detected'}
                </div>
                <div style={{ fontWeight: 800, color: trialBalance.isBalanced ? '#166534' : '#DC2626' }}>
                  {trialBalance.isBalanced ? 'PASSED' : 'DISCREPANCY'}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. AUDIT & RECONCILIATION DETAILS */}
      {activeTab === 'reconciliation' && (
        <div style={sectionCardStyle}>
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                {isBengali ? '৭টি স্বয়ংক্রিয় আর্থিক অডিট ও নিরীক্ষা ফলাফল' : '7-Check Automated Financial Audit Details'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: '#64748B' }}>
                {isBengali
                  ? 'প্রতিটি ট্রানজ্যাকশন শেষে স্বয়ংক্রিয়ভাবে হিসাবের সত্যতা ও সংগতি যাচাই করা হয়'
                  : 'Automated verification across all sub-ledgers and double-entry General Ledger'}
              </p>
            </div>
          </div>

          {reconciliation && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reconciliation.checks.map((chk, idx) => {
                const passed = chk.isMatched;
                return (
                  <div
                    key={chk.checkName}
                    style={{
                      padding: '16px 20px',
                      borderRadius: '12px',
                      border: passed ? '1px solid #E2E8F0' : '1px solid #FCA5A5',
                      backgroundColor: passed ? '#FFFFFF' : '#FEF2F2',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <span style={{ fontSize: '22px' }}>{passed ? '✅' : '❌'}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A' }}>
                          {idx + 1}. {chk.checkName}
                        </div>
                        <div style={{ fontSize: '0.8125rem', color: '#64748B', marginTop: '2px' }}>
                          {chk.description || (isBengali ? 'সম্পূর্ণ সংগতিপূর্ণ' : 'Balanced')}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          backgroundColor: passed ? '#DCFCE7' : '#FEE2E2',
                          color: passed ? '#15803D' : '#DC2626',
                        }}
                      >
                        {passed ? 'PASSED' : 'DISCREPANCY'}
                      </span>
                      {chk.differenceMinor !== 0 && (
                        <div style={{ fontSize: '0.8125rem', color: '#DC2626', fontWeight: 700, marginTop: '4px' }}>
                          {isBengali ? 'পার্থক্য: ' : 'Discrepancy: '}
                          {formatTk(chk.differenceMinor)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Styles
const kpiCardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  padding: '18px 20px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
};

const kpiLabelStyle: React.CSSProperties = {
  fontSize: '0.8125rem',
  fontWeight: 600,
  color: '#64748B',
};

const kpiValueStyle: React.CSSProperties = {
  fontSize: '1.375rem',
  fontWeight: 800,
  marginTop: '2px',
};

const kpiSubtextStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#94A3B8',
  marginTop: '4px',
};

const sectionCardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '16px',
  padding: '24px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
};

const sectionHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '20px',
  flexWrap: 'wrap',
  gap: '12px',
};

const downloadButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 14px',
  borderRadius: '8px',
  border: '1px solid #16C2FF',
  backgroundColor: '#F0F9FF',
  color: '#0284C7',
  fontWeight: 700,
  fontSize: '0.875rem',
  cursor: 'pointer',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '0.875rem',
};

const tableHeaderRowStyle: React.CSSProperties = {
  backgroundColor: '#F8FAFC',
  borderBottom: '1px solid #E2E8F0',
};

const tableThStyle: React.CSSProperties = {
  padding: '10px 12px',
  textAlign: 'left',
  fontWeight: 700,
  color: '#475569',
};

const tableRowStyle: React.CSSProperties = {
  borderBottom: '1px solid #F1F5F9',
};

const tableTdStyle: React.CSSProperties = {
  padding: '10px 12px',
  color: '#334155',
};

const agingBadgeStyle: React.CSSProperties = {
  backgroundColor: '#F8FAFC',
  borderRadius: '10px',
  border: '1px solid #E2E8F0',
  padding: '12px 14px',
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
};

const agingBadgeLabelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#64748B',
};

const agingBadgeValStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 800,
  color: '#0F172A',
};

const typePillStyle = (type: string): React.CSSProperties => {
  let bg = '#F1F5F9';
  let text = '#475569';
  if (type === 'ASSET') {
    bg = '#DCFCE7';
    text = '#15803D';
  } else if (type === 'LIABILITY') {
    bg = '#FEE2E2';
    text = '#DC2626';
  } else if (type === 'EQUITY') {
    bg = '#E0F2FE';
    text = '#0369A1';
  } else if (type === 'REVENUE') {
    bg = '#FEF9C3';
    text = '#A16207';
  } else if (type === 'EXPENSE') {
    bg = '#F3E8FF';
    text = '#7E22CE';
  }
  return {
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '0.6875rem',
    fontWeight: 700,
    backgroundColor: bg,
    color: text,
  };
};
