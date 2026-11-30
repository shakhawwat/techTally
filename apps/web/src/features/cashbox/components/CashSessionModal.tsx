import React, { useState } from 'react';
import { cashboxService } from '../services/cashboxService';
import type { CashSessionPublic } from '../types/cashbox.types';

interface CashSessionModalProps {
  businessId: string;
  isOpen: boolean;
  activeSession: CashSessionPublic | null;
  currentGlBalancePoisha: number;
  onClose: () => void;
  onSuccess: () => void;
  isBengali: boolean;
}

export const CashSessionModal: React.FC<CashSessionModalProps> = ({
  businessId,
  isOpen,
  activeSession,
  currentGlBalancePoisha,
  onClose,
  onSuccess,
  isBengali,
}) => {
  const isClosing = !!activeSession;

  const [countedAmountStr, setCountedAmountStr] = useState('');
  const [notes, setNotes] = useState('');
  const [reconciliationNotes, setReconciliationNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const countedFloat = parseFloat(countedAmountStr) || 0;
  const countedPoisha = Math.round(countedFloat * 100);

  // Computed variance
  const variancePoisha = countedAmountStr !== ''
    ? countedPoisha - (isClosing ? currentGlBalancePoisha : currentGlBalancePoisha)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (countedAmountStr === '' || isNaN(countedFloat) || countedFloat < 0) {
      setError(isBengali ? 'সঠিক গণনা করা টাকার পরিমাণ দিন (০ বা তার বেশি)' : 'Enter valid physical counted cash (>= 0)');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (isClosing) {
        const res = await cashboxService.closeSession(businessId, activeSession.id, {
          closingCountedPoisha: countedPoisha,
          closingNotes: notes.trim() || undefined,
          reconciliationNotes: reconciliationNotes.trim() || undefined,
        });

        if (res.success) {
          onSuccess();
          onClose();
        } else {
          setError(res.error?.message || 'Failed to close session');
        }
      } else {
        const res = await cashboxService.openSession(businessId, {
          openingCountedPoisha: countedPoisha,
          openingNotes: notes.trim() || undefined,
        });

        if (res.success) {
          onSuccess();
          onClose();
        } else {
          setError(res.error?.message || 'Failed to open session');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Session action failed');
    } finally {
      setLoading(false);
    }
  };

  const formatTk = (poisha: number) => {
    return `৳${(Math.abs(poisha) / 100).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          maxWidth: '500px',
          width: '100%',
          padding: '24px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '24px' }}>{isClosing ? '🔒' : '🔓'}</span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {isClosing
                ? isBengali ? 'দিনের ক্যাশ হিসাব বন্ধ ও সমন্বয় (Daily Closing)' : 'Close Cash Drawer Session'
                : isBengali ? 'দিনের ক্যাশ ড্রয়ার শুরু (Open Shift)' : 'Open Cash Drawer Session'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#64748B' }}
          >
            ✕
          </button>
        </div>

        {error && (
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
            {error}
          </div>
        )}

        {/* Informational Box */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '14px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
              {isBengali ? 'সিস্টেমের বর্তমান লেজার ক্যাশ (GL)' : 'Authoritative System Ledger Cash'}:
            </span>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
              {formatTk(currentGlBalancePoisha)}
            </span>
          </div>
          {isClosing && activeSession && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#64748B' }}>
              <span>{isBengali ? 'সকালের শুরুর ব্যালেন্স' : 'Morning Opening Balance'}:</span>
              <span>{formatTk(activeSession.openingCountedPoisha)}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              {isClosing
                ? isBengali ? 'হাতে গণনা করা বর্তমান নগদ টাকা (৳)*' : 'Physical Cash Counted in Drawer (BDT)*'
                : isBengali ? 'সকালে গণনা করা শুরুর নগদ টাকা (৳)*' : 'Opening Counted Cash in Drawer (BDT)*'}
            </label>
            <input
              type="number"
              step="any"
              min="0"
              required
              value={countedAmountStr}
              onChange={(e) => setCountedAmountStr(e.target.value)}
              placeholder="0.00"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                fontSize: '1.2rem',
                fontWeight: 800,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Real-time Variance Calculation */}
          {countedAmountStr !== '' && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                marginBottom: '16px',
                backgroundColor: variancePoisha === 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: variancePoisha === 0 ? '1px solid #10B981' : '1px solid #EF4444',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: variancePoisha === 0 ? '#059669' : '#DC2626' }}>
                  {variancePoisha === 0
                    ? isBengali ? '✓ ক্যাশ হিসাব সম্পূর্ণ মিলেছে' : '✓ Physical count matches Ledger'
                    : variancePoisha < 0
                    ? isBengali ? `নগদ টাকায় ${formatTk(variancePoisha)} ঘাটতি (Shortage)` : `Cash Shortage of ${formatTk(variancePoisha)}`
                    : isBengali ? `নগদ টাকায় ${formatTk(variancePoisha)} উদ্বৃত্ত (Surplus)` : `Cash Surplus of ${formatTk(variancePoisha)}`}
                </div>
                <div style={{ fontSize: '0.725rem', color: '#64748B', marginTop: '2px' }}>
                  {isBengali
                    ? 'কোন কৃত্রিম ব্যালেন্সিং এন্ট্রি তৈরি হবে না। পার্থক্যটি অডিট ট্রেইলে সংরক্ষিত হবে।'
                    : 'No phantom balancing journal is created. Discrepancy is logged to audit trail.'}
                </div>
              </div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: variancePoisha === 0 ? '#059669' : '#DC2626' }}>
                {variancePoisha < 0 ? `-${formatTk(variancePoisha)}` : formatTk(variancePoisha)}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'মন্তব্য / বিবরণ' : 'Notes'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isClosing
                ? isBengali ? 'দিনের শেষ ক্যাশ গণনা' : 'End of day closing remarks'
                : isBengali ? 'সকালের ক্যাশ ড্রয়ার ওপেনিং নোট' : 'Shift opening note'}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                fontSize: '0.9rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {isClosing && variancePoisha !== 0 && countedAmountStr !== '' && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#DC2626', marginBottom: '6px' }}>
                {isBengali ? 'পার্থক্য / ঘাটতির কারণ (Reconciliation Note)*' : 'Discrepancy Explanation (Required)*'}
              </label>
              <textarea
                required
                rows={2}
                value={reconciliationNotes}
                onChange={(e) => setReconciliationNotes(e.target.value)}
                placeholder={isBengali ? 'ঘাটতি বা অতিরিক্ত টাকার কারণ লিখুন' : 'Explain cash count discrepancy'}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #FCA5A5',
                  fontSize: '0.85rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '10px 16px',
                backgroundColor: '#F1F5F9',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {isBengali ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                backgroundColor: isClosing ? '#D97706' : '#16C2FF',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {loading
                ? (isBengali ? 'প্রক্রিয়াকরণ হচ্ছে...' : 'Processing...')
                : isClosing
                ? (isBengali ? 'হিসাব বন্ধ নিশ্চিত করুন' : 'Confirm Close Session')
                : (isBengali ? 'সেশন শুরু করুন' : 'Confirm Open Session')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
