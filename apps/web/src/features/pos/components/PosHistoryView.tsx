import React, { useState, useEffect } from 'react';
import type { POSCheckoutPublic } from '@techytally/contracts';
import { posApiService } from '../services/posApiService';

interface PosHistoryViewProps {
  businessId: string;
  isBengali: boolean;
  onViewReceipt: (checkout: POSCheckoutPublic) => void;
}

export const PosHistoryView: React.FC<PosHistoryViewProps> = ({
  businessId,
  isBengali,
  onViewReceipt,
}) => {
  const [transactions, setTransactions] = useState<POSCheckoutPublic[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [checkoutType, setCheckoutType] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const loadTransactions = async () => {
    setIsLoading(true);
    try {
      const res = await posApiService.listTransactions(businessId, {
        page,
        limit: 15,
        search: search.trim() || undefined,
        checkoutType: checkoutType || undefined,
      });

      if (res.success && res.data) {
        setTransactions(res.data.transactions || []);
        setTotal(res.data.total || 0);
      }
    } catch (err) {
      console.error('Failed to load POS transactions', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [businessId, page, checkoutType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadTransactions();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        height: '100%',
      }}
    >
      {/* Filters Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBengali ? 'রসিদ বা চালান নম্বর দিয়ে খুঁজুন...' : 'Search by receipt or invoice #...'}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              backgroundColor: '#16C2FF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'অনুসন্ধান' : 'Search'}
          </button>
        </form>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select
            value={checkoutType}
            onChange={(e) => {
              setCheckoutType(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              backgroundColor: '#FFFFFF',
              outline: 'none',
            }}
          >
            <option value="">{isBengali ? 'সব পেমেন্ট মাধ্যম' : 'All Payment Modes'}</option>
            <option value="CASH">{isBengali ? 'নগদ (Cash)' : 'Cash'}</option>
            <option value="CREDIT">{isBengali ? 'বাকি (Credit)' : 'Credit'}</option>
            <option value="PARTIAL">{isBengali ? 'আংশিক (Partial)' : 'Partial'}</option>
            <option value="BANK">{isBengali ? 'ব্যাংক (Bank)' : 'Bank'}</option>
          </select>

          <button
            type="button"
            onClick={loadTransactions}
            style={{
              padding: '8px 12px',
              backgroundColor: '#F1F5F9',
              color: '#475569',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            🔄
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div
        style={{
          flex: 1,
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ flex: 1, overflowX: 'auto', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', position: 'sticky', top: 0 }}>
              <tr>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>
                  {isBengali ? 'রসিদ ও চালান' : 'Receipt & Invoice'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>
                  {isBengali ? 'তারিখ ও সময়' : 'Date & Time'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>
                  {isBengali ? 'গ্রাহক' : 'Customer'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>
                  {isBengali ? 'ক্যাশিয়ার' : 'Cashier'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>
                  {isBengali ? 'মাধ্যম' : 'Mode'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>
                  {isBengali ? 'মোট বিক্রয়' : 'Total'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>
                  {isBengali ? 'জমা' : 'Paid'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>
                  {isBengali ? 'বাকি' : 'Due'}
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'center' }}>
                  {isBengali ? 'অ্যাকশন' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                    ⏳ {isBengali ? 'লেনদেন লোড হচ্ছে...' : 'Loading transactions...'}
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                    📦 {isBengali ? 'কোনো লেনদেন পাওয়া যায়নি' : 'No checkout transactions found'}
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    style={{ borderBottom: '1px solid #F1F5F9' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#0284C7' }}>{tx.receiptNumber}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{tx.invoiceNumber}</div>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748B' }}>
                      {new Date(tx.transactionDate).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>
                        {tx.customerName || (isBengali ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in')}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748B' }}>
                      {tx.cashierName || 'Cashier'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor:
                            tx.checkoutType === 'CASH'
                              ? '#ECFDF5'
                              : tx.checkoutType === 'CREDIT'
                              ? '#FEF3C7'
                              : tx.checkoutType === 'PARTIAL'
                              ? '#EFF6FF'
                              : '#F5F3FF',
                          color:
                            tx.checkoutType === 'CASH'
                              ? '#059669'
                              : tx.checkoutType === 'CREDIT'
                              ? '#D97706'
                              : tx.checkoutType === 'PARTIAL'
                              ? '#2563EB'
                              : '#7C3AED',
                        }}
                      >
                        {tx.checkoutType}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>
                      {formatMoney(tx.totalMinor)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#059669', fontWeight: 700 }}>
                      {formatMoney(tx.paidMinor)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: tx.outstandingMinor > 0 ? '#D97706' : '#94A3B8', fontWeight: 700 }}>
                      {formatMoney(tx.outstandingMinor)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => onViewReceipt(tx)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#FFFFFF',
                          color: '#0284C7',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        🧾 {isBengali ? 'রসিদ' : 'Receipt'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.8rem',
            color: '#64748B',
          }}
        >
          <div>
            {isBengali ? `সর্বমোট ${total} টি লেনদেন` : `Total ${total} transactions`}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                backgroundColor: page <= 1 ? '#F1F5F9' : '#FFFFFF',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              ← {isBengali ? 'আগের' : 'Prev'}
            </button>
            <span style={{ padding: '4px 8px', fontWeight: 600 }}>
              {isBengali ? `পৃষ্ঠা ${page}` : `Page ${page}`}
            </span>
            <button
              type="button"
              disabled={page * 15 >= total}
              onClick={() => setPage(page + 1)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                backgroundColor: page * 15 >= total ? '#F1F5F9' : '#FFFFFF',
                cursor: page * 15 >= total ? 'not-allowed' : 'pointer',
              }}
            >
              {isBengali ? 'পরের' : 'Next'} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
