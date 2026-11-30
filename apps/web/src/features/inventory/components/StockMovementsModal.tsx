import React, { useState } from 'react';
import type { StockMovementPublic } from '../types/inventory.types';

interface StockMovementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  movements: StockMovementPublic[];
  onReverseMovement: (movementId: string, reason: string) => Promise<any>;
  isBengali: boolean;
}

export const StockMovementsModal: React.FC<StockMovementsModalProps> = ({
  isOpen,
  onClose,
  movements,
  onReverseMovement,
  isBengali,
}) => {
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleConfirmReverse = async () => {
    if (!reversingId) return;
    if (!reversalReason.trim()) {
      setError(isBengali ? 'বাতিলের কারণ উল্লেখ করুন।' : 'Please enter a reversal reason.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onReverseMovement(reversingId, reversalReason.trim());
      setReversingId(null);
      setReversalReason('');
    } catch (err: any) {
      setError(err.message || 'Reversal failed');
    } finally {
      setSubmitting(false);
    }
  };

  const getMovementLabel = (type: string) => {
    switch (type) {
      case 'OPENING_STOCK':
        return { text: isBengali ? 'প্রারম্ভিক স্টক' : 'Opening Stock', color: '#0284C7', bg: '#E0F2FE' };
      case 'STOCK_ADJUSTMENT_IN':
        return { text: isBengali ? 'স্টক বৃদ্ধি (ইন)' : 'Adjustment In', color: '#059669', bg: '#DCFCE7' };
      case 'STOCK_ADJUSTMENT_OUT':
        return { text: isBengali ? 'স্টক ঘাটতি/ক্ষতি (আউট)' : 'Adjustment Out', color: '#DC2626', bg: '#FEE2E2' };
      case 'REVERSAL':
        return { text: isBengali ? 'লেনদেন বাতিল (রিভার্সাল)' : 'Compensating Reversal', color: '#4F46E5', bg: '#EEF2FF' };
      default:
        return { text: type, color: '#475569', bg: '#F1F5F9' };
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '850px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A', fontWeight: 700 }}>
              {isBengali ? 'স্টক মুভমেন্ট অডিট লেজার' : 'Stock Movement Audit Ledger'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>
              {isBengali ? 'সকল ইনভেন্টরি হ্রাস-বৃদ্ধি ও ভাউচারের ইতিহাস' : 'Authoritative chronological stock flow and reversal records'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#94A3B8', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {error && (
            <div
              style={{
                backgroundColor: '#FEE2E2',
                border: '1px solid #FCA5A5',
                color: '#DC2626',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '0.85rem',
              }}
            >
              {error}
            </div>
          )}

          {reversingId && (
            <div
              style={{
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#92400E' }}>
                {isBengali ? '⚠️ মুভমেন্ট রিভার্সাল কনফার্মেশন' : '⚠️ Confirm Movement Reversal'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#78350F' }}>
                {isBengali
                  ? 'এই সমন্বয়টি বাতিল করলে স্টক স্বয়ংক্রিয়ভাবে পূর্বাবস্থায় ফিরে যাবে এবং জেনারেল লেজারে একটি বিপরীত ভাউচার পোস্ট হবে।'
                  : 'Reversing this movement will restore stock on hand and post an equal and opposite General Ledger journal entry.'}
              </div>
              <input
                type="text"
                required
                placeholder={isBengali ? 'বাতিলের সুনির্দিষ্ট কারণ লিখুন...' : 'Enter reason for reversal...'}
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setReversingId(null);
                    setReversalReason('');
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isBengali ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReverse}
                  disabled={submitting}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: '#DC2626',
                    color: '#FFFFFF',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {submitting ? (isBengali ? 'রিভার্স হচ্ছে...' : 'Reversing...') : (isBengali ? 'রিভার্স নিশ্চিত করুন' : 'Confirm Reversal')}
                </button>
              </div>
            </div>
          )}

          {movements.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#94A3B8' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📦</div>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                {isBengali ? 'এখনও কোনো স্টক মুভমেন্ট রেকর্ড করা হয়নি' : 'No stock movements recorded yet'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '10px 8px' }}>{isBengali ? 'তারিখ' : 'Date'}</th>
                    <th style={{ padding: '10px 8px' }}>{isBengali ? 'পণ্য' : 'Product'}</th>
                    <th style={{ padding: '10px 8px' }}>{isBengali ? 'ধরণ' : 'Type'}</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>{isBengali ? 'পরিমাণ' : 'Quantity'}</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>{isBengali ? 'মোট মূল্য' : 'Total Value'}</th>
                    <th style={{ padding: '10px 8px' }}>{isBengali ? 'কারণ / নোট' : 'Reason / Note'}</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>{isBengali ? 'অ্যাকশন' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => {
                    const tag = getMovementLabel(m.movementType);
                    const isReversible =
                      m.status === 'POSTED' &&
                      m.movementType !== 'REVERSAL' &&
                      m.movementType !== 'OPENING_STOCK';

                    return (
                      <tr
                        key={m.id}
                        style={{
                          borderBottom: '1px solid #F1F5F9',
                          opacity: m.status === 'REVERSED' ? 0.6 : 1,
                        }}
                      >
                        <td style={{ padding: '10px 8px', color: '#64748B', whiteSpace: 'nowrap' }}>
                          {new Date(m.transactionDate).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '10px 8px', fontWeight: 600, color: '#0F172A' }}>
                          <div>{m.productName || 'Product'}</div>
                          {m.productSku && (
                            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>{m.productSku}</span>
                          )}
                        </td>
                        <td style={{ padding: '10px 8px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor: tag.bg,
                              color: tag.color,
                            }}
                          >
                            {tag.text}
                          </span>
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700 }}>
                          {m.quantityIn > 0 ? `+${m.quantityIn}` : `-${m.quantityOut}`} {m.unit}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>
                          ৳{(m.totalCostMinor / 100).toFixed(2)}
                        </td>
                        <td style={{ padding: '10px 8px', color: '#475569', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {m.reason || m.notes || '-'}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                          {m.status === 'REVERSED' ? (
                            <span style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600 }}>
                              {isBengali ? 'বাতিলকৃত' : 'Reversed'}
                            </span>
                          ) : isReversible ? (
                            <button
                              type="button"
                              onClick={() => {
                                setReversingId(m.id);
                                setReversalReason('');
                              }}
                              style={{
                                padding: '4px 8px',
                                borderRadius: '6px',
                                border: '1px solid #FECACA',
                                backgroundColor: '#FFF5F5',
                                color: '#DC2626',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {isBengali ? 'রিভার্স' : 'Reverse'}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'flex-end',
            backgroundColor: '#F8FAFC',
            borderRadius: '0 0 16px 16px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#475569',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
