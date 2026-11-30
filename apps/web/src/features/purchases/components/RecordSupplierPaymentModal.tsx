import React, { useState } from 'react';
import { PurchaseInvoicePublic } from '../../invoices/types/invoice.types';
import { invoiceApiService } from '../../invoices/services/invoiceApiService';
import { formatPoisha, parseToPoisha } from '../../khata/utils/money';

interface RecordSupplierPaymentModalProps {
  businessId: string;
  invoice: PurchaseInvoicePublic;
  isBengali?: boolean;
  onClose: () => void;
  onSuccess: (updatedInvoice: PurchaseInvoicePublic) => void;
}

export const RecordSupplierPaymentModal: React.FC<RecordSupplierPaymentModalProps> = ({
  businessId,
  invoice,
  isBengali = true,
  onClose,
  onSuccess,
}) => {
  const [amountStr, setAmountStr] = useState(
    (invoice.outstandingMinor / 100).toFixed(2)
  );
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK'>('CASH');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [description, setDescription] = useState('');
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let amountMinor: number;
    try {
      amountMinor = parseToPoisha(amountStr);
    } catch (err: any) {
      setError(err.message || (isBengali ? 'সঠিক টাকার পরিমাণ দিন' : 'Enter valid payment amount'));
      return;
    }

    if (amountMinor <= 0) {
      setError(isBengali ? 'টাকার পরিমাণ ০ এর বেশি হতে হবে' : 'Amount must be greater than zero');
      return;
    }

    if (amountMinor > invoice.outstandingMinor) {
      setError(
        isBengali
          ? `পরিশোধের পরিমাণ বকেয়া দেনা (${formatPoisha(invoice.outstandingMinor, { isBengali })}) এর চেয়ে বেশি হতে পারবে না`
          : `Payout cannot exceed balance due (${formatPoisha(invoice.outstandingMinor, { isBengali: false })})`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await invoiceApiService.recordSupplierPayment(businessId, invoice.publicId, {
        amountMinor,
        paymentMethod,
        receiptNumber: receiptNumber.trim() || undefined,
        description: description.trim() || undefined,
        paymentDate: new Date(paymentDate).toISOString(),
      });

      if (!res.success || !res.data) {
        throw new Error(res.error?.message || (isBengali ? 'পেমেন্ট প্রদান ব্যর্থ হয়েছে' : 'Payment recording failed'));
      }

      onSuccess(res.data);
      onClose();
    } catch (err: any) {
      setError(err.message || (isBengali ? 'ত্রুটি ঘটেছে' : 'An error occurred'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '480px',
          padding: '28px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#0F172A' }}>
              {isBengali ? 'সরবরাহকারী বিল পরিশোধ' : 'Record Supplier Payout'}
            </h2>
            <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
              #{invoice.invoiceNumber} • {invoice.supplierName || (isBengali ? 'সাধারণ সরবরাহকারী' : 'Standard Supplier')}
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.25rem',
              color: '#94A3B8',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Due Summary Card */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            padding: '14px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{isBengali ? 'মোট বিল' : 'Bill Total'}</div>
            <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.95rem' }}>
              {formatPoisha(invoice.totalMinor, { isBengali })}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{isBengali ? 'পরিশোধিত' : 'Paid'}</div>
            <div style={{ fontWeight: 600, color: '#059669', fontSize: '0.95rem' }}>
              {formatPoisha(invoice.paidMinor, { isBengali })}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600 }}>
              {isBengali ? 'বকেয়া দেনা' : 'Balance Due'}
            </div>
            <div style={{ fontWeight: 700, color: '#DC2626', fontSize: '1.05rem' }}>
              {formatPoisha(invoice.outstandingMinor, { isBengali })}
            </div>
          </div>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'পরিশোধের পরিমাণ (টাকা)*' : 'Payout Amount (BDT)*'}
            </label>
            <input
              type="text"
              required
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '1.1rem',
                fontWeight: 700,
                color: '#0F172A',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'পরিশোধ মাধ্যম*' : 'Payment Method*'}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'CASH' | 'BANK')}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  backgroundColor: 'white',
                  boxSizing: 'border-box',
                }}
              >
                <option value="CASH">{isBengali ? '💵 নগদ ক্যাশ' : '💵 Cash'}</option>
                <option value="BANK">{isBengali ? '🏦 ব্যাংক / চেক' : '🏦 Bank / Cheque'}</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'তারিখ*' : 'Payment Date*'}
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'ভাউচার / চেক নম্বর (ঐচ্ছিক)' : 'Voucher / Ref No (Optional)'}
            </label>
            <input
              type="text"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              placeholder={isBengali ? 'VR-2026-001' : 'VR-2026-001'}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '0.9rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              {isBengali ? 'বিবরণ / নোট (ঐচ্ছিক)' : 'Description (Optional)'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isBengali ? 'সরবরাহকারী বিলের আংশিক দেনা পরিশোধ' : 'Settlement of supplier due'}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '0.9rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                flex: 1,
                padding: '12px',
                backgroundColor: '#F1F5F9',
                color: '#475569',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isBengali ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 2,
                padding: '12px',
                backgroundColor: '#059669',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? (isBengali ? 'রেকর্ড হচ্ছে...' : 'Saving...') : (isBengali ? 'পরিশোধ সম্পন্ন করুন' : 'Confirm Payout')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
