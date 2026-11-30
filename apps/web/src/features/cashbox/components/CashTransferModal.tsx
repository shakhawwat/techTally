import React, { useState } from 'react';
import { cashboxService } from '../services/cashboxService';

interface CashTransferModalProps {
  businessId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  isBengali: boolean;
}

export const CashTransferModal: React.FC<CashTransferModalProps> = ({
  businessId,
  isOpen,
  onClose,
  onSuccess,
  isBengali,
}) => {
  const [direction, setDirection] = useState<'CASH_TO_BANK' | 'BANK_TO_CASH'>('CASH_TO_BANK');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountFloat = parseFloat(amountStr);
    if (isNaN(amountFloat) || amountFloat <= 0) {
      setError(isBengali ? 'সঠিক টাকার পরিমাণ লিখুন' : 'Enter a valid amount greater than 0');
      return;
    }

    const amountPoisha = Math.round(amountFloat * 100);

    try {
      setLoading(true);
      setError(null);

      const defaultDesc = direction === 'CASH_TO_BANK'
        ? isBengali ? 'ক্যাশ থেকে ব্যাংক অ্যাকাউন্টে জমা' : 'Cash deposit to Bank'
        : isBengali ? 'ব্যাংক থেকে ক্যাশ ড্রয়ারে উত্তোলন' : 'Bank withdrawal to Cashbox';

      const res = await cashboxService.recordTransfer(businessId, {
        direction,
        amountPoisha,
        description: description.trim() || defaultDesc,
        referenceNumber: referenceNumber.trim() || undefined,
      });

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error?.message || 'Transfer failed');
      }
    } catch (err: any) {
      setError(err?.message || 'Transfer failed');
    } finally {
      setLoading(false);
    }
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
          maxWidth: '460px',
          width: '100%',
          padding: '24px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '24px' }}>🏦</span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {isBengali ? 'ক্যাশ ⇄ ব্যাংক ট্রান্সফার' : 'Cash ⇄ Bank Transfer'}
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

        <form onSubmit={handleSubmit}>
          {/* Direction Toggle */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'ট্রান্সফারের দিক*' : 'Transfer Direction*'}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setDirection('CASH_TO_BANK')}
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  border: direction === 'CASH_TO_BANK' ? '2px solid #6366F1' : '1px solid #CBD5E1',
                  backgroundColor: direction === 'CASH_TO_BANK' ? 'rgba(99, 102, 241, 0.08)' : '#F8FAFC',
                  color: direction === 'CASH_TO_BANK' ? '#4F46E5' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {isBengali ? 'ক্যাশ ➔ ব্যাংক জমা' : 'Cash ➔ Bank'}
              </button>
              <button
                type="button"
                onClick={() => setDirection('BANK_TO_CASH')}
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  border: direction === 'BANK_TO_CASH' ? '2px solid #6366F1' : '1px solid #CBD5E1',
                  backgroundColor: direction === 'BANK_TO_CASH' ? 'rgba(99, 102, 241, 0.08)' : '#F8FAFC',
                  color: direction === 'BANK_TO_CASH' ? '#4F46E5' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {isBengali ? 'ব্যাংক ➔ ক্যাশ উত্তোলন' : 'Bank ➔ Cash'}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'টাকার পরিমাণ (৳)*' : 'Amount (BDT)*'}
            </label>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                fontSize: '1.1rem',
                fontWeight: 700,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'বিবরণ' : 'Description'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isBengali ? 'ব্যাংক ডিপোজিট বা এটিএম উত্তোলন' : 'Bank deposit or ATM withdrawal'}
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

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
              {isBengali ? 'ব্যাংক রেফারেন্স / চেক নং' : 'Bank Reference / Cheque #'}
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="CHK-1002"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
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
                backgroundColor: '#6366F1',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {loading ? (isBengali ? 'প্রক্রিয়াকরণ হচ্ছে...' : 'Processing...') : (isBengali ? 'ট্রান্সফার নিশ্চিত করুন' : 'Confirm Transfer')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
