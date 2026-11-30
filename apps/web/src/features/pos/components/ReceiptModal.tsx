import React, { useState } from 'react';
import type { POSReceiptPublic, POSCheckoutPublic } from '@techytally/contracts';

interface ReceiptModalProps {
  receipt?: POSReceiptPublic | null;
  checkout?: POSCheckoutPublic | null;
  businessName: string;
  isBengali: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  receipt,
  checkout,
  businessName,
  isBengali,
  onClose,
}) => {
  const [printFormat, setPrintFormat] = useState<'thermal' | 'a4'>('thermal');

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const receiptNumber = receipt?.receiptNumber || checkout?.receiptNumber || 'N/A';
  const invoiceNumber = receipt?.invoiceNumber || checkout?.invoiceNumber || 'N/A';
  const cashierName = receipt?.cashierName || checkout?.cashierName || 'Cashier';
  const terminalName = receipt?.terminalName || checkout?.terminalName || 'Counter 1';
  const transactionDate = receipt?.transactionDateTime || checkout?.transactionDate || new Date().toISOString();
  const customerName = receipt?.customerName || checkout?.customerName || (isBengali ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in Customer');
  const lineItems = receipt?.lineItems || checkout?.lineItems || [];
  const subtotalMinor = receipt?.subtotalMinor ?? checkout?.subtotalMinor ?? 0;
  const discountMinor = receipt?.discountMinor ?? checkout?.discountMinor ?? 0;
  const taxMinor = receipt?.taxMinor ?? checkout?.taxMinor ?? 0;
  const grandTotalMinor = receipt?.grandTotalMinor ?? checkout?.totalMinor ?? 0;
  const paidMinor = receipt?.paidMinor ?? checkout?.paidMinor ?? 0;
  const changeDueMinor = receipt?.changeDueMinor ?? checkout?.changeDueMinor ?? 0;
  const outstandingMinor = receipt?.outstandingMinor ?? checkout?.outstandingMinor ?? 0;
  const checkoutType = receipt?.checkoutType || checkout?.checkoutType || 'CASH';

  const handlePrint = () => {
    window.print();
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
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <div
        className="pos-receipt-modal"
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: printFormat === 'thermal' ? '400px' : '650px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          transition: 'max-width 0.2s ease',
        }}
      >
        {/* Modal Controls (Hidden in Print) */}
        <div
          className="no-print"
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setPrintFormat('thermal')}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: printFormat === 'thermal' ? '#16C2FF' : '#CBD5E1',
                backgroundColor: printFormat === 'thermal' ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
                color: printFormat === 'thermal' ? '#0284C7' : '#475569',
              }}
            >
              🧾 {isBengali ? 'থার্মাল (৮০ মিমি)' : 'Thermal 80mm'}
            </button>
            <button
              type="button"
              onClick={() => setPrintFormat('a4')}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: printFormat === 'a4' ? '#16C2FF' : '#CBD5E1',
                backgroundColor: printFormat === 'a4' ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
                color: printFormat === 'a4' ? '#0284C7' : '#475569',
              }}
            >
              📄 {isBengali ? 'ইনভয়েস (A4)' : 'Standard A4'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={handlePrint}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                backgroundColor: '#16C2FF',
                color: '#FFFFFF',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              🖨️ {isBengali ? 'প্রিন্ট করুন' : 'Print'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '6px 12px',
                backgroundColor: '#F1F5F9',
                color: '#475569',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper Container */}
        <div
          id="printable-receipt"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: printFormat === 'thermal' ? '20px 16px' : '32px',
            backgroundColor: '#FFFFFF',
            fontFamily: printFormat === 'thermal' ? 'monospace, "Courier New", Courier' : 'system-ui, -apple-system, sans-serif',
            color: '#0F172A',
          }}
        >
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <h2 style={{ margin: '0 0 4px 0', fontSize: printFormat === 'thermal' ? '1.2rem' : '1.5rem', fontWeight: 800 }}>
              {businessName}
            </h2>
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
              {isBengali ? 'পয়েন্ট অব সেল রসিদ' : 'Retail Sales Receipt'}
            </div>
            {receipt?.businessPhone && (
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                📞 {receipt.businessPhone}
              </div>
            )}
            <div style={{ borderBottom: '1px dashed #CBD5E1', margin: '12px 0' }} />
          </div>

          {/* Meta Details */}
          <div style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'রসিদ নম্বর:' : 'Receipt #:'}</span>
              <span style={{ fontWeight: 700 }}>{receiptNumber}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'চালান নম্বর:' : 'Invoice #:'}</span>
              <span style={{ fontWeight: 700 }}>{invoiceNumber}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'তারিখ ও সময়:' : 'Date & Time:'}</span>
              <span>{new Date(transactionDate).toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'ক্যাশিয়ার / টার্মিনাল:' : 'Cashier / Reg:'}</span>
              <span>{cashierName} • {terminalName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'গ্রাহক:' : 'Customer:'}</span>
              <span style={{ fontWeight: 600 }}>{customerName}</span>
            </div>
          </div>

          <div style={{ borderBottom: '1px solid #0F172A', margin: '10px 0' }} />

          {/* Line Items Table */}
          <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse', marginBottom: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                <th style={{ padding: '6px 0', fontWeight: 700 }}>{isBengali ? 'বিবরণ' : 'Item'}</th>
                <th style={{ padding: '6px 4px', textAlign: 'center', fontWeight: 700 }}>{isBengali ? 'পরিমাণ' : 'Qty'}</th>
                <th style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 700 }}>{isBengali ? 'দর' : 'Rate'}</th>
                <th style={{ padding: '6px 0', textAlign: 'right', fontWeight: 700 }}>{isBengali ? 'মোট' : 'Total'}</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px dashed #F1F5F9' }}>
                  <td style={{ padding: '6px 0' }}>
                    <div style={{ fontWeight: 600 }}>{item.productName}</div>
                    {item.sku && <div style={{ fontSize: '0.7rem', color: '#64748B' }}>SKU: {item.sku}</div>}
                    {item.lineDiscountMinor > 0 && (
                      <div style={{ fontSize: '0.7rem', color: '#EF4444' }}>
                        -{formatMoney(item.lineDiscountMinor)} ({isBengali ? 'ছাড়' : 'Disc'})
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '6px 4px', textAlign: 'center' }}>
                    {item.quantity} {item.unit}
                  </td>
                  <td style={{ padding: '6px 4px', textAlign: 'right' }}>
                    {formatMoney(item.unitPriceMinor)}
                  </td>
                  <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 700 }}>
                    {formatMoney(item.lineTotalMinor)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ borderBottom: '1px solid #0F172A', margin: '10px 0' }} />

          {/* Totals Section */}
          <div style={{ fontSize: '0.825rem', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isBengali ? 'সাবটোটাল:' : 'Subtotal:'}</span>
              <span>{formatMoney(subtotalMinor)}</span>
            </div>
            {discountMinor > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#EF4444' }}>
                <span>{isBengali ? 'মোট ছাড়:' : 'Total Discount:'}</span>
                <span>-{formatMoney(discountMinor)}</span>
              </div>
            )}
            {taxMinor > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{isBengali ? 'ভ্যাট / ট্যাক্স:' : 'Tax / VAT:'}</span>
                <span>{formatMoney(taxMinor)}</span>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '1rem',
                borderTop: '1px solid #0F172A',
                borderBottom: '1px solid #0F172A',
                padding: '6px 0',
                margin: '4px 0',
              }}
            >
              <span>{isBengali ? 'সর্বমোট প্রদেয়:' : 'Grand Total:'}</span>
              <span>{formatMoney(grandTotalMinor)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {isBengali ? 'পরিশোধের মাধ্যম:' : 'Payment Mode:'} ({checkoutType})
              </span>
              <span style={{ fontWeight: 700 }}>{formatMoney(paidMinor)}</span>
            </div>

            {changeDueMinor > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 700 }}>
                <span>{isBengali ? 'ফেরত দেওয়া হয়েছে (Change):' : 'Change Due:'}</span>
                <span>{formatMoney(changeDueMinor)}</span>
              </div>
            )}

            {outstandingMinor > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#D97706', fontWeight: 700 }}>
                <span>{isBengali ? 'বাকি খাতা পাওনা (Receivable):' : 'Credit Due (Khata):'}</span>
                <span>{formatMoney(outstandingMinor)}</span>
              </div>
            )}
          </div>

          <div style={{ borderBottom: '1px dashed #CBD5E1', margin: '18px 0 12px 0' }} />

          {/* Footer */}
          <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#64748B' }}>
            <p style={{ margin: '0 0 4px 0', fontWeight: 600 }}>
              {isBengali ? 'ধন্যবাদ, আবার আসবেন!' : 'Thank you for your business!'}
            </p>
            <p style={{ margin: 0, fontSize: '0.7rem' }}>
              {isBengali ? 'techyTally দ্বারা ডিজিটাল রশিদ উৎপাদিত' : 'Powered by techyTally POS Engine'}
            </p>
          </div>
        </div>
      </div>

      {/* Embedded Print CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .pos-receipt-modal,
          .pos-receipt-modal * {
            visibility: visible;
          }
          .no-print {
            display: none !important;
          }
          .pos-receipt-modal {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
        }
      `}</style>
    </div>
  );
};
