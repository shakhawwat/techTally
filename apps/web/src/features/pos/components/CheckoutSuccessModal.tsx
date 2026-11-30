import React from 'react';
import type { POSCheckoutPublic } from '@techytally/contracts';

interface CheckoutSuccessModalProps {
  checkout: POSCheckoutPublic;
  isBengali: boolean;
  onViewReceipt: () => void;
  onNewSale: () => void;
}

export const CheckoutSuccessModal: React.FC<CheckoutSuccessModalProps> = ({
  checkout,
  isBengali,
  onViewReceipt,
  onNewSale,
}) => {
  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '460px',
          padding: '28px 24px',
          textAlign: 'center',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Animated Checkmark Circle */}
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            color: '#10B981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            marginBottom: '16px',
          }}
        >
          ✓
        </div>

        <h2 style={{ margin: '0 0 6px 0', fontSize: '1.4rem', fontWeight: 800, color: '#0F172A' }}>
          {isBengali ? 'বিক্রয় সফলভাবে সম্পন্ন হয়েছে!' : 'Sale Completed Successfully!'}
        </h2>
        <p style={{ margin: '0 0 20px 0', fontSize: '0.875rem', color: '#64748B' }}>
          {isBengali
            ? 'হিসাবের লেজার ও ইনভেন্টরি স্টক স্বয়ংক্রিয়ভাবে আপডেট হয়েছে।'
            : 'General Ledger journals and inventory stock have been posted.'}
        </p>

        {/* Details Card */}
        <div
          style={{
            width: '100%',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
            padding: '16px',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            fontSize: '0.85rem',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>{isBengali ? 'রসিদ নম্বর:' : 'Receipt #:'}</span>
            <span style={{ fontWeight: 700, color: '#0284C7' }}>{checkout.receiptNumber}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>{isBengali ? 'চালান নম্বর:' : 'Invoice #:'}</span>
            <span style={{ fontWeight: 600 }}>{checkout.invoiceNumber}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>{isBengali ? 'গ্রাহক:' : 'Customer:'}</span>
            <span style={{ fontWeight: 600 }}>
              {checkout.customerName || (isBengali ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in')}
            </span>
          </div>

          <div style={{ borderBottom: '1px solid #E2E8F0', margin: '4px 0' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1rem' }}>
            <span>{isBengali ? 'মোট বিক্রয়:' : 'Total Sale:'}</span>
            <span style={{ color: '#0F172A' }}>{formatMoney(checkout.totalMinor)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 700 }}>
            <span>{isBengali ? 'নগদ গ্রহণ:' : 'Paid:'}</span>
            <span>{formatMoney(checkout.paidMinor)}</span>
          </div>

          {checkout.changeDueMinor > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 700 }}>
              <span>{isBengali ? 'ফেরত দেওয়া হয়েছে (Change):' : 'Change Due:'}</span>
              <span>{formatMoney(checkout.changeDueMinor)}</span>
            </div>
          )}

          {checkout.outstandingMinor > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#D97706', fontWeight: 700 }}>
              <span>{isBengali ? 'বাকি রইল (Khata Due):' : 'Remaining Due:'}</span>
              <span>{formatMoney(checkout.outstandingMinor)}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            type="button"
            onClick={onViewReceipt}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              border: '1px solid #16C2FF',
              backgroundColor: 'rgba(22, 194, 255, 0.1)',
              color: '#0284C7',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <span>🧾</span>
            <span>{isBengali ? 'রসিদ দেখুন ও প্রিন্ট করুন' : 'View & Print Receipt'}</span>
          </button>

          <button
            type="button"
            onClick={onNewSale}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#16C2FF',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.95rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(22, 194, 255, 0.35)',
            }}
          >
            {isBengali ? 'নতুন বিক্রি শুরু করুন (New Sale)' : 'Start New Sale'}
          </button>
        </div>
      </div>
    </div>
  );
};
