import React, { useState } from 'react';
import { cashboxService } from '../services/cashboxService';

interface OwnerCapitalModalProps {
  businessId: string;
  isOpen: boolean;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  onClose: () => void;
  onSuccess: () => void;
  isBengali: boolean;
}

export const OwnerCapitalModal: React.FC<OwnerCapitalModalProps> = ({
  businessId,
  isOpen,
  type,
  onClose,
  onSuccess,
  isBengali,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isDeposit = type === 'DEPOSIT';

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

      const defaultDesc = isDeposit
        ? isBengali ? 'মালিকের মূলধন জমা' : 'Owner Capital Deposit'
        : isBengali ? 'মালিকের ব্যক্তিগত উত্তোলন' : 'Owner Capital Withdrawal';

      const payload = {
        amountPoisha,
        description: description.trim() || defaultDesc,
        referenceNumber: referenceNumber.trim() || undefined,
      };

      const res = isDeposit
        ? await cashboxService.recordCapitalDeposit(businessId, payload)
        : await cashboxService.recordCapitalWithdrawal(businessId, payload);

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error?.message || 'Transaction failed');
      }
    } catch (err: any) {
      setError(err?.message || 'Transaction failed');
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
            <span style={{ fontSize: '24px' }}>{isDeposit ? '💼' : '🏧'}</span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {isDeposit
                ? isBengali ? 'মালিকের মূলধন জমা (ক্যাপিটাল)' : 'Owner Capital Deposit'
                : isBengali ? 'মালিকের ব্যক্তিগত উত্তোলন (ড্রয়িংস)' : 'Owner Drawings / Withdrawal'}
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
              placeholder={isDeposit
                ? isBengali ? 'ব্যবসায়ে নতুন মূলধন সংযোজন' : 'Capital investment'
                : isBengali ? 'ব্যক্তিগত বা পারিবারিক প্রয়োজনে উত্তোলন' : 'Personal withdrawal'}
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
              {isBengali ? 'রেফারেন্স / নোট (ঐচ্ছিক)' : 'Reference # (Optional)'}
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="REF-001"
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
                backgroundColor: isDeposit ? '#0284C7' : '#F59E0B',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {loading
                ? (isBengali ? 'সংরক্ষণ হচ্ছে...' : 'Saving...')
                : isDeposit
                ? (isBengali ? 'মূলধন জমা করুন' : 'Confirm Deposit')
                : (isBengali ? 'উত্তোলন সম্পন্ন করুন' : 'Confirm Withdrawal')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
