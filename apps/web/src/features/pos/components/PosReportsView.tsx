import React, { useState, useEffect } from 'react';
import type { POSDailyReport } from '@techytally/contracts';
import { posApiService } from '../services/posApiService';

interface PosReportsViewProps {
  businessId: string;
  isBengali: boolean;
}

export const PosReportsView: React.FC<PosReportsViewProps> = ({
  businessId,
  isBengali,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [report, setReport] = useState<POSDailyReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const loadReport = async () => {
    setIsLoading(true);
    try {
      const res = await posApiService.getDailyReport(businessId, selectedDate);
      if (res.success && res.data) {
        setReport(res.data);
      }
    } catch (err) {
      console.error('Failed to load POS daily report', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [businessId, selectedDate]);

  const summary = report?.summary;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        height: '100%',
        overflowY: 'auto',
      }}
    >
      {/* Top Header & Date Filter */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
            📊 {isBengali ? 'দৈনিক বিক্রয় ও ক্যাশিয়ার রিপোর্ট' : 'Daily Sales & POS Report'}
          </h3>
          <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
            {isBengali
              ? 'বাস্তব ডাবল-এন্ট্রি এবং শিফট সেশনের তথ্যের ভিত্তিতে তৈরি'
              : 'Derived directly from double-entry ledger & shift session data'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              outline: 'none',
              backgroundColor: '#FFFFFF',
            }}
          />
          <button
            type="button"
            onClick={loadReport}
            style={{
              padding: '8px 14px',
              backgroundColor: '#16C2FF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            🔄 {isBengali ? 'রিফ্রেশ' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* KPI Metrics Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
        }}
      >
        {[
          {
            title: isBengali ? 'আজকের মোট বিক্রয়' : "Today's Total Sales",
            value: formatMoney(summary?.todayTotalSalesMinor || 0),
            color: '#0284C7',
            bg: '#F0F9FF',
            icon: '💰',
          },
          {
            title: isBengali ? 'মোট লেনদেন সংখ্যা' : 'Transactions Count',
            value: (summary?.todaySalesCount || 0).toString(),
            color: '#7C3AED',
            bg: '#F5F3FF',
            icon: '🧾',
          },
          {
            title: isBengali ? 'নগদ বিক্রয়' : 'Cash Sales',
            value: formatMoney(summary?.todayCashSalesMinor || 0),
            color: '#059669',
            bg: '#ECFDF5',
            icon: '💵',
          },
          {
            title: isBengali ? 'বাকি বিক্রয়' : 'Credit Sales',
            value: formatMoney(summary?.todayCreditSalesMinor || 0),
            color: '#D97706',
            bg: '#FEF3C7',
            icon: '📖',
          },
          {
            title: isBengali ? 'আংশিক বিক্রয়' : 'Partial Sales',
            value: formatMoney(summary?.todayPartialSalesMinor || 0),
            color: '#2563EB',
            bg: '#EFF6FF',
            icon: '⚖️',
          },
          {
            title: isBengali ? 'বকেয়া চেকআউট পাওনা' : 'Outstanding Receivables',
            value: formatMoney(summary?.todayOutstandingMinor || 0),
            color: '#DC2626',
            bg: '#FEF2F2',
            icon: '⚠️',
          },
        ].map((card, idx) => (
          <div
            key={idx}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid #E2E8F0',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>{card.title}</span>
              <span style={{ backgroundColor: card.bg, padding: '4px 6px', borderRadius: '6px', fontSize: '0.9rem' }}>
                {card.icon}
              </span>
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: card.color }}>
              {isLoading ? '...' : card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Two Column Section: Top Products & Cashier Performance */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '16px',
        }}
      >
        {/* Top Selling Products */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
            🏆 {isBengali ? 'সর্বোচ্চ বিক্রিত পণ্য (Top Products)' : 'Top Selling Products'}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B' }}>
                  <th style={{ padding: '8px 0' }}>{isBengali ? 'পণ্য' : 'Product'}</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>{isBengali ? 'সংখ্যা' : 'Qty'}</th>
                  <th style={{ padding: '8px 0', textAlign: 'right' }}>{isBengali ? 'মোট আয়' : 'Revenue'}</th>
                </tr>
              </thead>
              <tbody>
                {report?.topSellingProducts && report.topSellingProducts.length > 0 ? (
                  report.topSellingProducts.map((p, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px dashed #F1F5F9' }}>
                      <td style={{ padding: '8px 0', fontWeight: 600, color: '#0F172A' }}>
                        {idx + 1}. {p.productName}
                      </td>
                      <td style={{ padding: '8px 4px', textAlign: 'center', color: '#64748B' }}>
                        {p.quantitySold}
                      </td>
                      <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700, color: '#0284C7' }}>
                        {formatMoney(p.totalRevenueMinor)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: '20px', color: '#94A3B8' }}>
                      {isBengali ? 'কোনো পণ্য বিক্রি রেকর্ড নেই' : 'No sales recorded for this date'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sales By Cashier */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
            👨‍💼 {isBengali ? 'ক্যাশিয়ার অনুযায়ী বিক্রি (By Cashier)' : 'Sales by Cashier'}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B' }}>
                  <th style={{ padding: '8px 0' }}>{isBengali ? 'ক্যাশিয়ার' : 'Cashier'}</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>{isBengali ? 'লেনদেন' : 'Count'}</th>
                  <th style={{ padding: '8px 0', textAlign: 'right' }}>{isBengali ? 'মোট বিক্রি' : 'Volume'}</th>
                  <th style={{ padding: '8px 0', textAlign: 'right' }}>{isBengali ? 'নগদ জমা' : 'Cash'}</th>
                </tr>
              </thead>
              <tbody>
                {report?.salesByCashier && report.salesByCashier.length > 0 ? (
                  report.salesByCashier.map((c, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px dashed #F1F5F9' }}>
                      <td style={{ padding: '8px 0', fontWeight: 600, color: '#0F172A' }}>
                        {c.cashierName}
                      </td>
                      <td style={{ padding: '8px 4px', textAlign: 'center', color: '#64748B' }}>
                        {c.salesCount}
                      </td>
                      <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700, color: '#0284C7' }}>
                        {formatMoney(c.totalSalesMinor)}
                      </td>
                      <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                        {formatMoney(c.cashCollectedMinor)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#94A3B8' }}>
                      {isBengali ? 'কোনো ক্যাশিয়ার তথ্য নেই' : 'No cashier records for this date'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
