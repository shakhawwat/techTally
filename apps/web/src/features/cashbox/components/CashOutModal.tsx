import React, { useState } from 'react';
import { cashboxService } from '../services/cashboxService';
import type { ExpenseCategoryPublic } from '../types/cashbox.types';

interface CashOutModalProps {
  businessId: string;
  isOpen: boolean;
  categories: ExpenseCategoryPublic[];
  onClose: () => void;
  onSuccess: () => void;
  isBengali: boolean;
}

export const CashOutModal: React.FC<CashOutModalProps> = ({
  businessId,
  isOpen,
  categories,
  onClose,
  onSuccess,
  isBengali,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [categoryCode, setCategoryCode] = useState('SNACKS');
  const [description, setDescription] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountFloat = parseFloat(amountStr);
    if (isNaN(amountFloat) || amountFloat <= 0) {
      setError(isBengali ? 'সঠিক খরচের পরিমাণ লিখুন' : 'Enter a valid expense amount greater than 0');
      return;
    }

    const amountPoisha = Math.round(amountFloat * 100);

    try {
      setLoading(true);
      setError(null);

      const res = await cashboxService.recordExpense(businessId, {
        amountPoisha,
        categoryCode,
        description: description.trim() || (isBengali ? 'নগদ খরচ' : 'Cash Expense'),
        payeeName: payeeName.trim() || undefined,
        receiptNumber: receiptNumber.trim() || undefined,
      });

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error?.message || 'Failed to record expense');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to record expense');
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
            <span style={{ fontSize: '24px' }}>📤</span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {isBengali ? 'নগদ খরচ (ক্যাশ আউট)' : 'Record Cash Expense'}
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
              {isBengali ? 'খরচের খাত (ক্যাটাগরি)*' : 'Expense Category*'}
            </label>
            <select
              value={categoryCode}
              onChange={(e) => setCategoryCode(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                fontSize: '0.9rem',
                outline: 'none',
                backgroundColor: 'white',
                boxSizing: 'border-box',
              }}
            >
              {categories.map((cat) => (
                <option key={cat.code} value={cat.code}>
                  {isBengali ? cat.nameBn : cat.name} ({cat.code})
                </option>
              ))}
              {categories.length === 0 && (
                <>
                  <option value="SNACKS">নাস্তা ও আপ্যায়ন (SNACKS)</option>
                  <option value="RENT">দোকান ভাড়া (RENT)</option>
                  <option value="UTILITIES">বিদ্যুৎ ও গ্যাস বিল (UTILITIES)</option>
                  <option value="SALARY">কর্মচারী বেতন (SALARY)</option>
                  <option value="TRANSPORT">যাতায়াত ও ভাড়া (TRANSPORT)</option>
                  <option value="SUPPLIES">স্টেশনারি ও প্যাকিং (SUPPLIES)</option>
                  <option value="MAINTENANCE">মেরামত খরচ (MAINTENANCE)</option>
                  <option value="OTHER">অন্যান্য খরচ (OTHER)</option>
                </>
              )}
            </select>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'বিবরণ*' : 'Description*'}
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isBengali ? 'উদা: অফিসের চা-নাস্তা খরচ' : 'e.g. Office tea and refreshments'}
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                {isBengali ? 'গ্রহীতার নাম' : 'Payee Name'}
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                placeholder={isBengali ? 'দোকান / ব্যক্তি' : 'Shop / Payee'}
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
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                {isBengali ? 'রসিদ / ভাউচার নং' : 'Voucher / Bill #'}
              </label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="VCH-001"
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
                backgroundColor: '#EF4444',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {loading ? (isBengali ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (isBengali ? 'নিশ্চিত করুন' : 'Confirm Cash Out')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
