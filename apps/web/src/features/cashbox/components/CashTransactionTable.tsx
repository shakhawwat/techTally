import React, { useState } from 'react';
import type { CashTransactionItemPublic } from '../types/cashbox.types';
import { cashboxService } from '../services/cashboxService';

interface CashTransactionTableProps {
  businessId: string;
  transactions: CashTransactionItemPublic[];
  isBengali: boolean;
  onRefresh: () => void;
}

export const CashTransactionTable: React.FC<CashTransactionTableProps> = ({
  businessId,
  transactions,
  isBengali,
  onRefresh,
}) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [reversingVoucherId, setReversingVoucherId] = useState<string | null>(null);
  const [reversalReason, setReversalReason] = useState<string>('');
  const [loadingReversal, setLoadingReversal] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const formatTk = (poisha: number) => {
    return `৳${(poisha / 100).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (filterType === 'INFLOW' && tx.direction !== 'INFLOW') return false;
    if (filterType === 'OUTFLOW' && tx.direction !== 'OUTFLOW') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const desc = tx.description?.toLowerCase() || '';
      const payee = tx.payeeOrPayerName?.toLowerCase() || '';
      const cat = tx.categoryName?.toLowerCase() || tx.categoryCode?.toLowerCase() || '';
      const ref = tx.receiptNumber?.toLowerCase() || '';
      return desc.includes(q) || payee.includes(q) || cat.includes(q) || ref.includes(q);
    }
    return true;
  });

  const handleReverse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversingVoucherId) return;

    try {
      setLoadingReversal(true);
      setActionError(null);

      const res = await cashboxService.reverseTransaction(businessId, reversingVoucherId, {
        reason: reversalReason.trim() || 'User requested reversal',
      });

      if (res.success) {
        setReversingVoucherId(null);
        setReversalReason('');
        onRefresh();
      } else {
        setActionError(res.error?.message || 'Failed to reverse transaction');
      }
    } catch (err: any) {
      setActionError(err?.message || 'Failed to reverse transaction');
    } finally {
      setLoadingReversal(false);
    }
  };

  const getBadgeStyle = (tx: CashTransactionItemPublic) => {
    if (tx.isReversed) {
      return {
        bg: '#F1F5F9',
        color: '#64748B',
        label: isBengali ? 'বাতিলকৃত' : 'Reversed',
      };
    }
    if (tx.direction === 'INFLOW') {
      return {
        bg: 'rgba(16, 185, 129, 0.1)',
        color: '#059669',
        label: isBengali ? 'ক্যাশ জমা' : 'Inflow',
      };
    }
    return {
      bg: 'rgba(239, 68, 68, 0.1)',
      color: '#DC2626',
      label: isBengali ? 'ক্যাশ খরচ' : 'Outflow',
    };
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #E2E8F0',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            {isBengali ? 'ক্যাশ লেনদেনের ইতিহাস' : 'Cashbox Transaction Ledger'}
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '4px 0 0 0' }}>
            {isBengali
              ? 'খাতার কালেকশন ও সরাসরি ক্যাশসহ সকল আদান-প্রদান'
              : 'Direct cash movements and Digital Khata payments affecting Cash on Hand'}
          </p>
        </div>

        {/* Filter and Search controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBengali ? 'খুঁজুন (বিবরণ, নাম, ভাউচার)...' : 'Search description, name...'}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              outline: 'none',
              width: '180px',
            }}
          />

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              outline: 'none',
              backgroundColor: 'white',
            }}
          >
            <option value="ALL">{isBengali ? 'সকল লেনদেন' : 'All Transactions'}</option>
            <option value="INFLOW">{isBengali ? 'শুধুমাত্র জমা (+)' : 'Inflow Only (+)'}</option>
            <option value="OUTFLOW">{isBengali ? 'শুধুমাত্র খরচ (-)' : 'Outflow Only (-)'}</option>
          </select>
        </div>
      </div>

      {actionError && (
        <div
          style={{
            padding: '10px 14px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '8px',
            color: '#DC2626',
            fontSize: '0.85rem',
            marginBottom: '16px',
          }}
        >
          {actionError}
        </div>
      )}

      {filteredTransactions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 16px', color: '#64748B' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🧾</div>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0F172A' }}>
            {isBengali ? 'কোনো লেনদেন পাওয়া যায়নি' : 'No transactions recorded'}
          </div>
          <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>
            {isBengali
              ? 'টাকা জমা বা খরচ এন্ট্রি দিলে এখানে সম্পূর্ণ লেজার ও রানিং ব্যালেন্স দেখতে পাবেন।'
              : 'Record cash in or cash out to see full transaction ledger and running balances.'}
          </div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #F1F5F9', color: '#64748B', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 8px' }}>{isBengali ? 'তারিখ ও সময়' : 'Date & Time'}</th>
                <th style={{ padding: '12px 8px' }}>{isBengali ? 'ধরণ' : 'Type'}</th>
                <th style={{ padding: '12px 8px' }}>{isBengali ? 'বিবরণ ও বিবরণী' : 'Description'}</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>{isBengali ? 'পরিমাণ (৳)' : 'Amount (BDT)'}</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>{isBengali ? 'রানিং ব্যালেন্স' : 'Balance'}</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>{isBengali ? 'পদক্ষেপ' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((tx) => {
                const badge = getBadgeStyle(tx);
                const isInflow = tx.direction === 'INFLOW';
                const formattedDate = new Date(tx.transactionDate).toLocaleDateString(isBengali ? 'bn-BD' : 'en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <tr
                    key={tx.id}
                    style={{
                      borderBottom: '1px solid #F1F5F9',
                      opacity: tx.isReversed ? 0.6 : 1,
                      textDecoration: tx.isReversed ? 'line-through' : 'none',
                    }}
                  >
                    <td style={{ padding: '14px 8px', color: '#64748B', whiteSpace: 'nowrap' }}>
                      {formattedDate}
                    </td>
                    <td style={{ padding: '14px 8px', whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor: badge.bg,
                          color: badge.color,
                          fontWeight: 700,
                          fontSize: '0.75rem',
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '14px 8px' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{tx.description}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                        {tx.payeeOrPayerName && <span>{tx.payeeOrPayerName} • </span>}
                        {tx.categoryName || tx.categoryCode ? <span>{tx.categoryName || tx.categoryCode} • </span> : null}
                        <span>{tx.sourceReference || tx.sourceType}</span>
                      </div>
                    </td>
                    <td
                      style={{
                        padding: '14px 8px',
                        textAlign: 'right',
                        fontWeight: 800,
                        color: tx.isReversed ? '#64748B' : isInflow ? '#059669' : '#DC2626',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isInflow ? `+${formatTk(tx.amountPoisha)}` : `-${formatTk(tx.amountPoisha)}`}
                    </td>
                    <td style={{ padding: '14px 8px', textAlign: 'right', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
                      {tx.runningBalancePoisha !== undefined ? formatTk(tx.runningBalancePoisha) : '—'}
                    </td>
                    <td style={{ padding: '14px 8px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {!tx.isReversed && tx.id.startsWith('csh_') && (
                        <button
                          type="button"
                          onClick={() => setReversingVoucherId(tx.id)}
                          style={{
                            padding: '4px 8px',
                            backgroundColor: '#FEF2F2',
                            color: '#DC2626',
                            border: '1px solid #FCA5A5',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {isBengali ? 'বাতিল' : 'Reverse'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Reversal Confirmation Modal */}
      {reversingVoucherId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 110,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '420px',
              width: '100%',
              padding: '24px',
            }}
          >
            <h4 style={{ margin: '0 0 12px 0', fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>
              {isBengali ? 'লেনদেনটি বাতিল করতে চান?' : 'Reverse this transaction?'}
            </h4>
            <p style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: 1.5, marginBottom: '16px' }}>
              {isBengali
                ? 'এটি একটি সমন্বয়মূলক বিপরীত জার্নাল এন্ট্রি তৈরি করবে এবং আসল ক্যাশ ব্যালেন্স পুনরুদ্ধার করবে।'
                : 'This will create an immutable compensating journal reversal and restore the cash ledger balance.'}
            </p>
            <form onSubmit={handleReverse}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'বাতিলের কারণ*' : 'Reversal Reason*'}
                </label>
                <input
                  type="text"
                  required
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder={isBengali ? 'ভুল এন্ট্রি সংশোধন' : 'Correction of error'}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setReversingVoucherId(null)}
                  disabled={loadingReversal}
                  style={{
                    padding: '8px 14px',
                    backgroundColor: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isBengali ? 'ফিরে যান' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={loadingReversal}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#DC2626',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {loadingReversal ? (isBengali ? 'বাতিল হচ্ছে...' : 'Reversing...') : (isBengali ? 'হ্যাঁ, বাতিল করুন' : 'Confirm Reversal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
