import React, { useState, useRef } from 'react';
import { POSCheckoutType } from '@techytally/contracts';

interface PaymentModalProps {
  grandTotalMinor: number;
  selectedCustomerId: string | null;
  customerName?: string | null;
  isBengali: boolean;
  isSubmitting: boolean;
  onConfirmCheckout: (data: {
    checkoutType: POSCheckoutType;
    amountTenderedMinor?: number;
    notes?: string;
    idempotencyKey: string;
  }) => void;
  onClose: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  grandTotalMinor,
  selectedCustomerId,
  customerName,
  isBengali,
  isSubmitting,
  onConfirmCheckout,
  onClose,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<POSCheckoutType>(POSCheckoutType.CASH);
  const [tenderedStr, setTenderedStr] = useState<string>((grandTotalMinor / 100).toString());
  const [partialCashStr, setPartialCashStr] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Stable idempotency key generated once per modal lifecycle
  const idempotencyKeyRef = useRef<string>(`pos_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const tenderedMinor = Math.round((parseFloat(tenderedStr) || 0) * 100);
  const partialCashMinor = Math.round((parseFloat(partialCashStr) || 0) * 100);

  // Change due for Cash
  const changeDueMinor = Math.max(0, tenderedMinor - grandTotalMinor);

  // Remaining due for Partial
  const partialRemainingMinor = Math.max(0, grandTotalMinor - partialCashMinor);

  const handleQuickAddCash = (addAmount: number) => {
    const current = parseFloat(tenderedStr) || 0;
    setTenderedStr((current + addAmount).toString());
  };

  const handleSetExactCash = () => {
    setTenderedStr((grandTotalMinor / 100).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (selectedMethod === POSCheckoutType.CASH) {
      if (tenderedMinor < grandTotalMinor) {
        setValidationError(
          isBengali
            ? 'নগদ প্রাপ্তির পরিমাণ সর্বমোট প্রদেয়ের চেয়ে কম হতে পারে না। আংশিক পরিশোধ হলে "আংশিক (Partial)" নির্বাচন করুন।'
            : 'Tendered cash cannot be less than grand total. Choose Partial payment for split amounts.'
        );
        return;
      }

      onConfirmCheckout({
        checkoutType: POSCheckoutType.CASH,
        amountTenderedMinor: tenderedMinor,
        notes: notes.trim() || undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });
    } else if (selectedMethod === POSCheckoutType.CREDIT) {
      if (!selectedCustomerId) {
        setValidationError(
          isBengali
            ? 'বাকি বিক্রির জন্য অবশ্যই রেজিস্টার্ড গ্রাহক নির্বাচন করতে হবে। সাধারণ খরিদ্দারের জন্য বাকি বিক্রি নিষিদ্ধ।'
            : 'A registered customer is strictly required for credit sales. Walk-in credit is not permitted.'
        );
        return;
      }

      onConfirmCheckout({
        checkoutType: POSCheckoutType.CREDIT,
        notes: notes.trim() || undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });
    } else if (selectedMethod === POSCheckoutType.PARTIAL) {
      if (!selectedCustomerId) {
        setValidationError(
          isBengali
            ? 'আংশিক বাকি বিক্রির জন্য অবশ্যই রেজিস্টার্ড গ্রাহক নির্বাচন করতে হবে।'
            : 'A registered customer is required for partially paid sales.'
        );
        return;
      }

      if (partialCashMinor <= 0) {
        setValidationError(
          isBengali
            ? 'নগদ জমার পরিমাণ অবশ্যই শূন্যের চেয়ে বেশি হতে হবে।'
            : 'Cash received must be greater than zero.'
        );
        return;
      }

      if (partialCashMinor >= grandTotalMinor) {
        setValidationError(
          isBengali
            ? 'নগদ জমার পরিমাণ সর্বমোট টাকার সমান বা বেশি হলে সাধারণ নগদ (CASH) নির্বাচন করুন।'
            : 'Cash received covers the entire total. Choose Full Cash checkout instead.'
        );
        return;
      }

      onConfirmCheckout({
        checkoutType: POSCheckoutType.PARTIAL,
        amountTenderedMinor: partialCashMinor,
        notes: notes.trim() || undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });
    } else if (selectedMethod === POSCheckoutType.BANK) {
      onConfirmCheckout({
        checkoutType: POSCheckoutType.BANK,
        amountTenderedMinor: grandTotalMinor,
        notes: notes.trim() || undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9998,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.25rem' }}>💳</span>
            <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0F172A' }}>
              {isBengali ? 'পেমেন্ট ও চেকআউট সম্পন্ন করুন' : 'Payment & Complete Checkout'}
            </span>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            style={{
              padding: '6px 10px',
              backgroundColor: '#F1F5F9',
              color: '#475569',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 600,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Amount Summary Pill */}
          <div
            style={{
              backgroundColor: '#F0F9FF',
              border: '1px solid #BAE6FD',
              borderRadius: '12px',
              padding: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369A1' }}>
                {isBengali ? 'সর্বমোট প্রদেয় বিল (Grand Total):' : 'Grand Total Payable:'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                {isBengali ? 'গ্রাহক:' : 'Customer:'} {customerName || (isBengali ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in')}
              </div>
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0284C7' }}>
              {formatMoney(grandTotalMinor)}
            </div>
          </div>

          {/* Payment Method Tabs */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
              {isBengali ? 'পরিশোধের মাধ্যম নির্বাচন করুন:' : 'Select Payment Method:'}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              {[
                { type: POSCheckoutType.CASH, label: isBengali ? 'নগদ (Cash)' : 'Cash', icon: '💵' },
                { type: POSCheckoutType.CREDIT, label: isBengali ? 'বাকি (Credit)' : 'Credit', icon: '📖' },
                { type: POSCheckoutType.PARTIAL, label: isBengali ? 'আংশিক (Partial)' : 'Partial', icon: '⚖️' },
                { type: POSCheckoutType.BANK, label: isBengali ? 'ব্যাংক (Bank)' : 'Bank', icon: '🏛️' },
              ].map((m) => (
                <button
                  key={m.type}
                  type="button"
                  onClick={() => {
                    setSelectedMethod(m.type);
                    setValidationError(null);
                  }}
                  style={{
                    padding: '10px 4px',
                    borderRadius: '10px',
                    border: '1px solid',
                    borderColor: selectedMethod === m.type ? '#16C2FF' : '#E2E8F0',
                    backgroundColor: selectedMethod === m.type ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
                    color: selectedMethod === m.type ? '#0284C7' : '#475569',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span style={{ fontSize: '1.1rem' }}>{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Workflow Fields */}
          {selectedMethod === POSCheckoutType.CASH && (
            <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'গ্রাহক থেকে নগদ প্রাপ্তি (Tendered Cash ৳):' : 'Cash Tendered (৳):'}
                </label>
                <input
                  type="number"
                  step="any"
                  autoFocus
                  value={tenderedStr}
                  onChange={(e) => setTenderedStr(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Quick Cash Buttons */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleSetExactCash}
                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  {isBengali ? 'হুবহু টাকা' : 'Exact'}
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddCash(50)}
                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  +৳৫০
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddCash(100)}
                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  +৳১০০
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddCash(500)}
                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  +৳৫০০
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddCash(1000)}
                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  +৳১০০০
                </button>
              </div>

              {/* Change Due Display */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '6px',
                  borderTop: '1px dashed #CBD5E1',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                <span style={{ color: '#059669' }}>
                  {isBengali ? 'ফেরত দিন (Change Due):' : 'Change Due:'}
                </span>
                <span style={{ color: '#059669', fontSize: '1.1rem', fontWeight: 800 }}>
                  {formatMoney(changeDueMinor)}
                </span>
              </div>
            </div>
          )}

          {selectedMethod === POSCheckoutType.CREDIT && (
            <div style={{ backgroundColor: '#FEF3C7', padding: '14px', borderRadius: '12px', border: '1px solid #FCD34D' }}>
              <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#92400E', marginBottom: '4px' }}>
                📖 {isBengali ? 'বাকি খাতা লেজার সংযুক্তি' : 'Khata Credit Receivable'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#78350F' }}>
                {selectedCustomerId ? (
                  <>
                    {isBengali ? 'এই বিক্রির সম্পূর্ণ টাকা' : 'The total amount of'}{' '}
                    <strong>{formatMoney(grandTotalMinor)}</strong>{' '}
                    {isBengali
                      ? `গ্রাহক "${customerName}" এর ডিজিটাল বাকি খাতায় পাওনা হিসাবে যুক্ত হবে।`
                      : `will be recorded as accounts receivable under customer "${customerName}".`}
                  </>
                ) : (
                  <span style={{ color: '#DC2626', fontWeight: 700 }}>
                    ⚠️ {isBengali
                      ? 'সতর্কতা: বাকি বিক্রির জন্য গ্রাহক আবশ্যক! অনুগ্রহ করে কার্ট থেকে গ্রাহক নির্বাচন করুন।'
                      : 'Warning: Registered customer is required! Please select a customer from the cart.'}
                  </span>
                )}
              </div>
            </div>
          )}

          {selectedMethod === POSCheckoutType.PARTIAL && (
            <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'নগদ জমা নেওয়া হলো (Cash Received ৳):' : 'Cash Received (৳):'}
                </label>
                <input
                  type="number"
                  step="any"
                  autoFocus
                  placeholder="0"
                  value={partialCashStr}
                  onChange={(e) => setPartialCashStr(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#D97706', fontWeight: 700 }}>
                  {isBengali ? 'বাকি রইল (Khata Due):' : 'Remaining Due (Khata):'}
                </span>
                <span style={{ color: '#D97706', fontWeight: 800 }}>
                  {formatMoney(partialRemainingMinor)}
                </span>
              </div>
            </div>
          )}

          {selectedMethod === POSCheckoutType.BANK && (
            <div style={{ backgroundColor: '#F0F9FF', padding: '14px', borderRadius: '12px', border: '1px solid #BAE6FD', fontSize: '0.8rem', color: '#0369A1' }}>
              🏛️ {isBengali
                ? 'অভ্যন্তরীণ ব্যাংক লেজার (হিসাব ১০১০) বুককিপিং এন্ট্রি রেকর্ড করা হবে। কোনো রিয়েল অনলাইন পেমেন্ট গেটওয়ে নয়।'
                : 'This records an internal bank ledger journal entry (Account 1010). No external card/gateway charge.'}
            </div>
          )}

          {/* Notes Input */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748B', marginBottom: '4px' }}>
              {isBengali ? 'মন্তব্য (ঐচ্ছিক):' : 'Transaction Note (Optional):'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isBengali ? 'যেমন: বিশেষ ছাড় বা কাস্টমার রেফারেন্স...' : 'e.g., Special discount or reference...'}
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

          {/* Validation Error Banner */}
          {validationError && (
            <div
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: '8px',
                padding: '10px',
                fontSize: '0.8rem',
                color: '#B91C1C',
                fontWeight: 600,
              }}
            >
              ⚠️ {validationError}
            </div>
          )}

          {/* CTA Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '14px',
              borderRadius: '12px',
              backgroundColor: isSubmitting ? '#94A3B8' : '#16C2FF',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 800,
              fontSize: '1rem',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '8px',
              boxShadow: isSubmitting ? 'none' : '0 4px 14px rgba(22, 194, 255, 0.4)',
            }}
          >
            {isSubmitting ? (
              <span>⏳ {isBengali ? 'প্রসেসিং হচ্ছে...' : 'Processing Transaction...'}</span>
            ) : (
              <>
                <span>✅</span>
                <span>{isBengali ? 'বিক্রয় নিশ্চিত করুন' : 'Confirm & Complete Sale'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
