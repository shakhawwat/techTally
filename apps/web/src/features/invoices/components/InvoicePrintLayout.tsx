import React from 'react';
import { SalesInvoicePublic, PurchaseInvoicePublic } from '../types/invoice.types';
import { formatPoisha } from '../../khata/utils/money';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';
import { PaymentStatusBadge } from './PaymentStatusBadge';

interface InvoicePrintLayoutProps {
  invoice: SalesInvoicePublic | PurchaseInvoicePublic;
  type: 'SALES' | 'PURCHASE';
  businessName: string;
  isBengali?: boolean;
  onClose: () => void;
}

export const InvoicePrintLayout: React.FC<InvoicePrintLayoutProps> = ({
  invoice,
  type,
  businessName,
  isBengali = true,
  onClose,
}) => {
  const isSales = type === 'SALES';
  const partnerName = isSales
    ? (invoice as SalesInvoicePublic).customerName || (isBengali ? 'সাধারণ কাস্টমার (ক্যাশ)' : 'Cash Customer')
    : (invoice as PurchaseInvoicePublic).supplierName || (isBengali ? 'সাধারণ সরবরাহকারী' : 'Standard Supplier');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto',
      }}
    >
      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            #printable-invoice-area, #printable-invoice-area * {
              visibility: visible;
            }
            #printable-invoice-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 20px !important;
              box-shadow: none !important;
              border: none !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}
      </style>

      {/* Control Bar (Hidden during print) */}
      <div
        className="no-print"
        style={{
          width: '100%',
          maxWidth: '820px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <div style={{ color: 'white', fontWeight: 600, fontSize: '1.1rem' }}>
          {isSales ? (isBengali ? 'বিক্রয় চালান প্রিন্ট' : 'Sales Invoice Print') : (isBengali ? 'ক্রয় বিল প্রিন্ট' : 'Purchase Bill Print')}
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handlePrint}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              backgroundColor: '#16C2FF',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <span>🖨️</span>
            <span>{isBengali ? 'প্রিন্ট করুন' : 'Print Invoice'}</span>
          </button>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              backgroundColor: '#334155',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>

      {/* Invoice Page Container */}
      <div
        id="printable-invoice-area"
        style={{
          width: '100%',
          maxWidth: '820px',
          backgroundColor: '#FFFFFF',
          borderRadius: '8px',
          padding: '40px',
          color: '#0F172A',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: '2px solid #E2E8F0',
            paddingBottom: '24px',
            marginBottom: '24px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  backgroundColor: '#16C2FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 800,
                  fontSize: '18px',
                }}
              >
                T
              </div>
              <div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#0F172A' }}>
                  {businessName || 'techyTally Business'}
                </h1>
                <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
                  {isBengali ? 'অনুমোদিত বাণিজ্যিক চালান' : 'Authorized Commercial Invoice'}
                </div>
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#16C2FF',
                letterSpacing: '0.5px',
                marginBottom: '4px',
              }}
            >
              {isSales
                ? (isBengali ? 'বিক্রয় চালান' : 'SALES INVOICE')
                : (isBengali ? 'ক্রয় বিল' : 'PURCHASE BILL')}
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#334155' }}>
              #{invoice.invoiceNumber}
            </div>
            <div style={{ marginTop: '6px', display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
              <InvoiceStatusBadge status={invoice.invoiceStatus} isBengali={isBengali} />
              <PaymentStatusBadge status={invoice.paymentStatus} isBengali={isBengali} />
            </div>
          </div>
        </div>

        {/* Bill To & Invoice Meta Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '24px',
            marginBottom: '32px',
          }}
        >
          <div
            style={{
              padding: '16px',
              backgroundColor: '#F8FAFC',
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '6px' }}>
              {isSales ? (isBengali ? 'গ্রাহক বিবরণী (বিল প্রাপক):' : 'Billed To:') : (isBengali ? 'সরবরাহকারী বিবরণী:' : 'Supplier:')}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A' }}>
              {partnerName}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '4px' }}>
              {isBengali ? 'পেমেন্ট মাধ্যম: ' : 'Payment Type: '}
              <span style={{ fontWeight: 600 }}>{invoice.paymentType}</span>
            </div>
          </div>

          <div
            style={{
              padding: '16px',
              backgroundColor: '#F8FAFC',
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'তারিখ:' : 'Date:'}</span>
              <span style={{ fontWeight: 600 }}>{new Date(isSales ? (invoice as SalesInvoicePublic).invoiceDate : (invoice as PurchaseInvoicePublic).purchaseDate).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'পরিশোধের শেষ তারিখ:' : 'Due Date:'}</span>
              <span style={{ fontWeight: 600 }}>{new Date(invoice.dueDate).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
              <span style={{ color: '#64748B' }}>{isBengali ? 'মুদ্রা:' : 'Currency:'}</span>
              <span style={{ fontWeight: 600 }}>{invoice.currency} (BDT)</span>
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '24px',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#F1F5F9', borderBottom: '2px solid #CBD5E1' }}>
              <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                {isBengali ? 'ক্রম' : 'SL'}
              </th>
              <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                {isBengali ? 'পণ্যের বিবরণ' : 'Item Description'}
              </th>
              <th style={{ padding: '10px 12px', textAlign: 'right', fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                {isBengali ? 'পরিমাণ' : 'Qty'}
              </th>
              <th style={{ padding: '10px 12px', textAlign: 'right', fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                {isBengali ? 'একক মূল্য' : 'Unit Price'}
              </th>
              <th style={{ padding: '10px 12px', textAlign: 'right', fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                {isBengali ? 'মোট' : 'Total'}
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.lineItems.map((item, index) => (
              <tr key={index} style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '12px', fontSize: '0.85rem', color: '#64748B' }}>
                  {index + 1}
                </td>
                <td style={{ padding: '12px', fontSize: '0.9rem', fontWeight: 600, color: '#0F172A' }}>
                  <div>{item.productName}</div>
                  {item.sku && (
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 400 }}>
                      SKU: {item.sku}
                    </div>
                  )}
                </td>
                <td style={{ padding: '12px', textAlign: 'right', fontSize: '0.9rem', color: '#334155' }}>
                  {item.quantity} {item.unit}
                </td>
                <td style={{ padding: '12px', textAlign: 'right', fontSize: '0.9rem', color: '#334155' }}>
                  {formatPoisha(item.unitPriceMinor, { isBengali })}
                </td>
                <td style={{ padding: '12px', textAlign: 'right', fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>
                  {formatPoisha(item.lineTotalMinor, { isBengali })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals & Notes Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '24px' }}>
          <div style={{ flex: 1 }}>
            {invoice.description && (
              <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {isBengali ? 'মন্তব্য / নোট:' : 'Notes / Remarks:'}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#334155' }}>{invoice.description}</div>
              </div>
            )}
            <div style={{ marginTop: '16px', fontSize: '0.75rem', color: '#94A3B8' }}>
              {isBengali
                ? 'এটি techyTally অনুমোদিত কম্পিউটার জেনারেটেড চালান। কোনো প্রকার ভুল পরিলক্ষিত হলে অবিলম্বে যোগাযোগ করুন।'
                : 'Computer generated invoice powered by techyTally authoritative double-entry general ledger.'}
            </div>
          </div>

          <div style={{ width: '300px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.9rem', color: '#475569' }}>
              <span>{isBengali ? 'সাবটোটাল:' : 'Subtotal:'}</span>
              <span>{formatPoisha(invoice.subtotalMinor, { isBengali })}</span>
            </div>
            {invoice.discountMinor > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.9rem', color: '#059669' }}>
                <span>{isBengali ? 'ছাড়:' : 'Discount:'}</span>
                <span>- {formatPoisha(invoice.discountMinor, { isBengali })}</span>
              </div>
            )}
            {invoice.taxMinor > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.9rem', color: '#475569' }}>
                <span>{isBengali ? 'ট্যাক্স / ভ্যাট:' : 'Tax / VAT:'}</span>
                <span>+ {formatPoisha(invoice.taxMinor, { isBengali })}</span>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '8px 0',
                borderTop: '2px solid #CBD5E1',
                fontSize: '1.05rem',
                fontWeight: 800,
                color: '#0F172A',
              }}
            >
              <span>{isBengali ? 'সর্বমোট:' : 'Grand Total:'}</span>
              <span>{formatPoisha(invoice.totalMinor, { isBengali })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.9rem', color: '#059669', fontWeight: 600 }}>
              <span>{isBengali ? 'পরিশোধিত:' : 'Paid:'}</span>
              <span>{formatPoisha(invoice.paidMinor, { isBengali })}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 0',
                borderTop: '1px dashed #CBD5E1',
                fontSize: '0.95rem',
                fontWeight: 700,
                color: invoice.outstandingMinor > 0 ? '#DC2626' : '#059669',
              }}
            >
              <span>{isBengali ? 'বকেয়া পাওনা:' : 'Balance Due:'}</span>
              <span>{formatPoisha(invoice.outstandingMinor, { isBengali })}</span>
            </div>
          </div>
        </div>

        {/* Signatures */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '60px',
            paddingTop: '16px',
          }}
        >
          <div style={{ textAlign: 'center', width: '180px', borderTop: '1px solid #CBD5E1', paddingTop: '8px', fontSize: '0.8rem', color: '#64748B' }}>
            {isBengali ? 'গ্রাহকের স্বাক্ষর' : "Customer's Signature"}
          </div>
          <div style={{ textAlign: 'center', width: '180px', borderTop: '1px solid #CBD5E1', paddingTop: '8px', fontSize: '0.8rem', color: '#64748B' }}>
            {isBengali ? 'অনুমোদিত স্বাক্ষর' : 'Authorized Signature'}
          </div>
        </div>
      </div>
    </div>
  );
};
