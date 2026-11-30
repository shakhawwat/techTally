import React, { useState } from 'react';
import { PurchaseInvoicePublic, InvoiceStatus } from '../../invoices/types/invoice.types';
import { invoiceApiService } from '../../invoices/services/invoiceApiService';
import { InvoiceStatusBadge } from '../../invoices/components/InvoiceStatusBadge';
import { PaymentStatusBadge } from '../../invoices/components/PaymentStatusBadge';
import { InvoiceTotalsPanel } from '../../invoices/components/InvoiceTotalsPanel';
import { InvoicePrintLayout } from '../../invoices/components/InvoicePrintLayout';
import { RecordSupplierPaymentModal } from './RecordSupplierPaymentModal';
import { formatPoisha } from '../../khata/utils/money';

interface PurchaseInvoiceDetailsModalProps {
  businessId: string;
  businessName: string;
  invoice: PurchaseInvoicePublic;
  isBengali?: boolean;
  onClose: () => void;
  onInvoiceUpdated: (updated: PurchaseInvoicePublic) => void;
}

export const PurchaseInvoiceDetailsModal: React.FC<PurchaseInvoiceDetailsModalProps> = ({
  businessId,
  businessName,
  invoice: initialInvoice,
  isBengali = true,
  onClose,
  onInvoiceUpdated,
}) => {
  const [invoice, setInvoice] = useState<PurchaseInvoicePublic>(initialInvoice);
  const [showPrint, setShowPrint] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isIssuing, setIsIssuing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleIssueInvoice = async () => {
    setIsIssuing(true);
    setError(null);
    try {
      const res = await invoiceApiService.issuePurchaseInvoice(businessId, invoice.publicId);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || (isBengali ? 'বিল ইস্যু ব্যর্থ হয়েছে' : 'Failed to issue purchase bill'));
      }
      setInvoice(res.data);
      onInvoiceUpdated(res.data);
    } catch (err: any) {
      setError(err.message || (isBengali ? 'ত্রুটি ঘটেছে' : 'Error issuing bill'));
    } finally {
      setIsIssuing(false);
    }
  };

  const handlePaymentSuccess = (updated: PurchaseInvoicePublic) => {
    setInvoice(updated);
    onInvoiceUpdated(updated);
  };

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(3px)',
          zIndex: 9998,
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
            maxWidth: '800px',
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
              padding: '20px 24px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#F8FAFC',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0F172A' }}>
                  #{invoice.invoiceNumber}
                </h2>
                <InvoiceStatusBadge status={invoice.invoiceStatus} isBengali={isBengali} />
                <PaymentStatusBadge status={invoice.paymentStatus} isBengali={isBengali} />
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '4px' }}>
                {isBengali ? 'ক্রয় ও সরবরাহকারী বিল বিস্তারিত' : 'Purchase Bill Details'} •{' '}
                {new Date(invoice.purchaseDate).toLocaleDateString()}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => setShowPrint(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  backgroundColor: '#FFFFFF',
                  color: '#334155',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>🖨️</span>
                <span>{isBengali ? 'প্রিন্ট' : 'Print'}</span>
              </button>
              <button
                onClick={onClose}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {error && (
              <div
                style={{
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                }}
              >
                {error}
              </div>
            )}

            {/* Supplier & Bill Info Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div style={{ padding: '14px', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                  {isBengali ? 'সরবরাহকারী তথ্য' : 'Supplier Information'}
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginTop: '4px' }}>
                  {invoice.supplierName || (isBengali ? 'সাধারণ সরবরাহকারী' : 'Standard Supplier')}
                </div>
                {invoice.supplierInvoiceReference && (
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px' }}>
                    {isBengali ? 'চালান রেফারেন্স: ' : 'Supplier Ref: '}
                    <span style={{ fontWeight: 600 }}>{invoice.supplierInvoiceReference}</span>
                  </div>
                )}
              </div>

              <div style={{ padding: '14px', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                  {isBengali ? 'পেমেন্ট শর্ত ও বকেয়া' : 'Payment & Due Date'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginTop: '4px' }}>
                  <span style={{ color: '#64748B' }}>{isBengali ? 'পেমেন্ট ধরন:' : 'Payment Type:'}</span>
                  <span style={{ fontWeight: 600 }}>{invoice.paymentType}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginTop: '2px' }}>
                  <span style={{ color: '#64748B' }}>{isBengali ? 'পরিশোধের শেষ তারিখ:' : 'Due Date:'}</span>
                  <span style={{ fontWeight: 600 }}>{new Date(invoice.dueDate).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
                {isBengali ? 'ক্রয়কৃত পণ্যের তালিকা' : 'Purchased Items'}
              </div>
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                      <th style={{ padding: '10px 14px', textAlign: 'left', color: '#475569', fontWeight: 600 }}>
                        {isBengali ? 'পণ্য' : 'Product'}
                      </th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', color: '#475569', fontWeight: 600 }}>
                        {isBengali ? 'পরিমাণ' : 'Quantity'}
                      </th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', color: '#475569', fontWeight: 600 }}>
                        {isBengali ? 'ক্রয় মূল্য' : 'Purchase Price'}
                      </th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', color: '#475569', fontWeight: 600 }}>
                        {isBengali ? 'মোট' : 'Total'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.lineItems.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: idx < invoice.lineItems.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
                        <td style={{ padding: '12px 14px', color: '#0F172A', fontWeight: 600 }}>
                          <div>{item.productName}</div>
                          {item.sku && <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 400 }}>SKU: {item.sku}</div>}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', color: '#334155' }}>
                          {item.quantity} {item.unit}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', color: '#334155' }}>
                          {formatPoisha(item.unitPriceMinor, { isBengali })}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0F172A', fontWeight: 700 }}>
                          {formatPoisha(item.lineTotalMinor, { isBengali })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals & Financial Breakdown */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <InvoiceTotalsPanel
                subtotalMinor={invoice.subtotalMinor}
                discountMinor={invoice.discountMinor}
                taxMinor={invoice.taxMinor}
                totalMinor={invoice.totalMinor}
                paidMinor={invoice.paidMinor}
                outstandingMinor={invoice.outstandingMinor}
                isBengali={isBengali}
              />
            </div>

            {/* Audit & Accounting Trail */}
            <div
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '14px',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '8px' }}>
                {isBengali ? 'হিসাব ও ইনভেন্টরি ট্রেইল (ডাবল এন্ট্রি)' : 'Double-Entry & Inventory Audit Trail'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '0.75rem', color: '#475569' }}>
                <div>
                  <span style={{ fontWeight: 600 }}>Journal: </span>
                  <span style={{ fontFamily: 'monospace' }}>{invoice.journalPublicId || 'None'}</span>
                </div>
                <div>
                  <span style={{ fontWeight: 600 }}>Khata Ref: </span>
                  <span style={{ fontFamily: 'monospace' }}>{invoice.khataTransactionPublicId || 'None'}</span>
                </div>
                <div>
                  <span style={{ fontWeight: 600 }}>Cashbox Ref: </span>
                  <span style={{ fontFamily: 'monospace' }}>{invoice.cashTransactionPublicId || 'None'}</span>
                </div>
                <div>
                  <span style={{ fontWeight: 600 }}>Movements: </span>
                  <span style={{ fontFamily: 'monospace' }}>
                    {invoice.inventoryMovementReferences?.length
                      ? `${invoice.inventoryMovementReferences.length} movements`
                      : 'None'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div
            style={{
              padding: '16px 24px',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              backgroundColor: '#F8FAFC',
            }}
          >
            <button
              onClick={onClose}
              style={{
                padding: '10px 18px',
                backgroundColor: '#E2E8F0',
                color: '#334155',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isBengali ? 'বন্ধ করুন' : 'Close'}
            </button>

            {invoice.invoiceStatus === InvoiceStatus.DRAFT && (
              <button
                onClick={handleIssueInvoice}
                disabled={isIssuing}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#059669',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  cursor: isIssuing ? 'not-allowed' : 'pointer',
                  opacity: isIssuing ? 0.7 : 1,
                }}
              >
                {isIssuing ? (isBengali ? 'ইস্যু হচ্ছে...' : 'Issuing...') : (isBengali ? 'বিল ইস্যু করুন' : 'Issue Bill')}
              </button>
            )}

            {invoice.invoiceStatus === InvoiceStatus.ISSUED && invoice.outstandingMinor > 0 && (
              <button
                onClick={() => setShowPaymentModal(true)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#059669',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isBengali ? 'বিল পরিশোধ করুন' : 'Record Payout'}
              </button>
            )}
          </div>
        </div>
      </div>

      {showPrint && (
        <InvoicePrintLayout
          invoice={invoice}
          type="PURCHASE"
          businessName={businessName}
          isBengali={isBengali}
          onClose={() => setShowPrint(false)}
        />
      )}

      {showPaymentModal && (
        <RecordSupplierPaymentModal
          businessId={businessId}
          invoice={invoice}
          isBengali={isBengali}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </>
  );
};
