import React, { useState, useEffect, useCallback } from 'react';
import {
  SalesInvoicePublic,
  SalesSummaryPublic,
  InvoiceStatus,
  InvoicePaymentStatus,
} from '../../invoices/types/invoice.types';
import { invoiceApiService } from '../../invoices/services/invoiceApiService';
import { InvoiceStatusBadge } from '../../invoices/components/InvoiceStatusBadge';
import { PaymentStatusBadge } from '../../invoices/components/PaymentStatusBadge';
import { SalesInvoiceBuilder } from './SalesInvoiceBuilder';
import { SalesInvoiceDetailsModal } from './SalesInvoiceDetailsModal';
import { RecordCustomerPaymentModal } from './RecordCustomerPaymentModal';
import { InvoicePrintLayout } from '../../invoices/components/InvoicePrintLayout';
import { formatPoisha } from '../../khata/utils/money';

interface SalesDashboardProps {
  businessId: string;
  businessName?: string;
  isBengali?: boolean;
}

export const SalesDashboard: React.FC<SalesDashboardProps> = ({
  businessId,
  businessName = '',
  isBengali = true,
}) => {
  const [summary, setSummary] = useState<SalesSummaryPublic | null>(null);
  const [invoices, setInvoices] = useState<SalesInvoicePublic[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals state
  const [showBuilder, setShowBuilder] = useState<boolean>(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoicePublic | null>(null);
  const [paymentInvoice, setPaymentInvoice] = useState<SalesInvoicePublic | null>(null);
  const [printInvoice, setPrintInvoice] = useState<SalesInvoicePublic | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, invRes] = await Promise.all([
        invoiceApiService.getSalesSummary(businessId),
        invoiceApiService.listSalesInvoices(businessId, { limit: 100 }),
      ]);

      if (sumRes.success && sumRes.data) {
        setSummary(sumRes.data);
      }
      if (invRes.success && invRes.data?.invoices) {
        setInvoices(invRes.data.invoices);
      }
    } catch (err: any) {
      setError(err.message || (isBengali ? 'তথ্য লোড করতে সমস্যা হয়েছে' : 'Failed to load sales data'));
    } finally {
      setLoading(false);
    }
  }, [businessId, isBengali]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filter & Search
  const filteredInvoices = invoices.filter((inv) => {
    if (activeFilter === 'DRAFT' && inv.invoiceStatus !== InvoiceStatus.DRAFT) return false;
    if (activeFilter === 'ISSUED' && inv.invoiceStatus !== InvoiceStatus.ISSUED) return false;
    if (activeFilter === 'UNPAID' && inv.paymentStatus !== InvoicePaymentStatus.UNPAID) return false;
    if (activeFilter === 'PARTIALLY_PAID' && inv.paymentStatus !== InvoicePaymentStatus.PARTIALLY_PAID) return false;
    if (activeFilter === 'PAID' && inv.paymentStatus !== InvoicePaymentStatus.PAID) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const numMatch = inv.invoiceNumber.toLowerCase().includes(q);
      const custMatch = inv.customerName ? inv.customerName.toLowerCase().includes(q) : false;
      const descMatch = inv.description ? inv.description.toLowerCase().includes(q) : false;
      if (!numMatch && !custMatch && !descMatch) return false;
    }

    return true;
  });

  const handleInvoiceCreated = (newInv: SalesInvoicePublic) => {
    setInvoices([newInv, ...invoices]);
    loadData();
  };

  const handleInvoiceUpdated = (updatedInv: SalesInvoicePublic) => {
    setInvoices(invoices.map((inv) => (inv.publicId === updatedInv.publicId ? updatedInv : inv)));
    loadData();
  };

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Title & Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            {isBengali ? 'বিক্রয় ও ইনভয়েস ব্যবস্থাপনা' : 'Sales & Invoices'}
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#64748B', margin: '4px 0 0' }}>
            {isBengali
              ? 'গ্রাহকদের বাণিজ্যিক চালান, প্রিন্ট রসিদ এবং ডিজিটাল খাতা বকেয়া আদায়'
              : 'Commercial invoices, print receipts, and receivables management'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => loadData()}
            disabled={loading}
            style={{
              padding: '10px 16px',
              backgroundColor: '#FFFFFF',
              color: '#334155',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            ↻ {isBengali ? 'রিফ্রেশ' : 'Refresh'}
          </button>
          <button
            onClick={() => setShowBuilder(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              backgroundColor: '#16C2FF',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(22, 194, 255, 0.2)',
            }}
          >
            <span>+</span>
            <span>{isBengali ? 'নতুন বিক্রয় চালান' : 'New Sales Invoice'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ backgroundColor: '#FEE2E2', color: '#DC2626', padding: '12px 16px', borderRadius: '8px', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {/* 4 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        {/* Total Sales */}
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748B' }}>
              {isBengali ? 'মোট বিক্রি' : 'Total Sales'}
            </span>
            <span style={{ fontSize: '1.25rem' }}>🏷️</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginTop: '8px' }}>
            {formatPoisha(summary?.totalSalesMinor ?? 0, { isBengali })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
            {isBengali ? 'চালান সংখ্যা: ' : 'Total Invoices: '}
            <span style={{ fontWeight: 600 }}>{summary?.totalInvoicesCount ?? 0}</span>
          </div>
        </div>

        {/* Cash Sales */}
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748B' }}>
              {isBengali ? 'নগদ বিক্রি' : 'Cash Sales'}
            </span>
            <span style={{ fontSize: '1.25rem' }}>💵</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', marginTop: '8px' }}>
            {formatPoisha(summary?.cashSalesMinor ?? 0, { isBengali })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
            {isBengali ? 'ক্যাশ ড্রয়ার অন্তর্ভুক্ত' : 'Settled to Cashbox'}
          </div>
        </div>

        {/* Credit Sales */}
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748B' }}>
              {isBengali ? 'বাকি বিক্রি' : 'Credit Sales'}
            </span>
            <span style={{ fontSize: '1.25rem' }}>📒</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#2563EB', marginTop: '8px' }}>
            {formatPoisha(summary?.creditSalesMinor ?? 0, { isBengali })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
            {isBengali ? 'গ্রাহক খাতা সমন্বিত' : 'Recorded in Khata'}
          </div>
        </div>

        {/* Outstanding Receivables */}
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748B' }}>
              {isBengali ? 'বকেয়া পাওনা' : 'Receivables Due'}
            </span>
            <span style={{ fontSize: '1.25rem' }}>⚠️</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#DC2626', marginTop: '8px' }}>
            {formatPoisha(summary?.outstandingReceivablesMinor ?? 0, { isBengali })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
            {isBengali ? 'বকেয়া চালান: ' : 'Unpaid Invoices: '}
            <span style={{ fontWeight: 600 }}>{summary?.unpaidInvoicesCount ?? 0}</span>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: isBengali ? 'সব চালান' : 'All Invoices' },
            { id: 'ISSUED', label: isBengali ? 'ইস্যু করা' : 'Issued' },
            { id: 'DRAFT', label: isBengali ? 'খসড়া' : 'Drafts' },
            { id: 'UNPAID', label: isBengali ? 'বকেয়া' : 'Unpaid' },
            { id: 'PARTIALLY_PAID', label: isBengali ? 'আংশিক' : 'Partially Paid' },
            { id: 'PAID', label: isBengali ? 'পরিশোধিত' : 'Paid' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: activeFilter === tab.id ? '#16C2FF' : '#F1F5F9',
                color: activeFilter === tab.id ? 'white' : '#475569',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ width: '260px' }}>
          <input
            type="text"
            placeholder={isBengali ? 'চালান নম্বর বা কাস্টমার খুঁজুন...' : 'Search invoices...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Invoice List Table */}
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', overflow: 'hidden' }}>
        {loading && invoices.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
            {isBengali ? 'চালান লোড হচ্ছে...' : 'Loading invoices...'}
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🧾</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A' }}>
              {isBengali ? 'কোনো বিক্রয় চালান পাওয়া যায়নি' : 'No sales invoices found'}
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748B', maxWidth: '400px', margin: '8px auto 16px' }}>
              {isBengali
                ? 'পণ্য বিক্রির হিসাব সংরক্ষণ করতে এবং কাস্টমারকে রসিদ দিতে নতুন চালান তৈরি করুন।'
                : 'Create your first sales invoice to track revenues and manage customer due accounts.'}
            </p>
            <button
              onClick={() => setShowBuilder(true)}
              style={{
                padding: '10px 20px',
                backgroundColor: '#16C2FF',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + {isBengali ? 'নতুন চালান তৈরি করুন' : 'Create Invoice'}
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 600 }}>{isBengali ? 'চালান #' : 'Invoice #'}</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 600 }}>{isBengali ? 'তারিখ' : 'Date'}</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 600 }}>{isBengali ? 'কাস্টমার' : 'Customer'}</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 600 }}>{isBengali ? 'ধরন' : 'Type'}</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', color: '#475569', fontWeight: 600 }}>{isBengali ? 'মোট' : 'Total'}</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', color: '#475569', fontWeight: 600 }}>{isBengali ? 'বকেয়া' : 'Due'}</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 600 }}>{isBengali ? 'অবস্থা' : 'Status'}</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>{isBengali ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv) => (
                  <tr key={inv.publicId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: '#0F172A' }}>
                      <span
                        onClick={() => setSelectedInvoice(inv)}
                        style={{ cursor: 'pointer', color: '#16C2FF', textDecoration: 'underline' }}
                      >
                        #{inv.invoiceNumber}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#475569' }}>
                      {new Date(inv.invoiceDate).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0F172A' }}>
                      {inv.customerName || (isBengali ? 'সাধারণ কাস্টমার (ক্যাশ)' : 'Cash Customer')}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor: inv.paymentType === 'CASH' ? '#ECFDF5' : '#EFF6FF',
                          color: inv.paymentType === 'CASH' ? '#059669' : '#2563EB',
                          fontWeight: 600,
                        }}
                      >
                        {inv.paymentType}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>
                      {formatPoisha(inv.totalMinor, { isBengali })}
                    </td>
                    <td
                      style={{
                        padding: '14px 16px',
                        textAlign: 'right',
                        fontWeight: 700,
                        color: inv.outstandingMinor > 0 ? '#DC2626' : '#059669',
                      }}
                    >
                      {formatPoisha(inv.outstandingMinor, { isBengali })}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <InvoiceStatusBadge status={inv.invoiceStatus} isBengali={isBengali} />
                        <PaymentStatusBadge status={inv.paymentStatus} isBengali={isBengali} />
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#F1F5F9',
                            color: '#334155',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {isBengali ? 'বিবরণ' : 'Details'}
                        </button>

                        <button
                          onClick={() => setPrintInvoice(inv)}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#F1F5F9',
                            color: '#334155',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          🖨️
                        </button>

                        {inv.invoiceStatus === InvoiceStatus.ISSUED && inv.outstandingMinor > 0 && (
                          <button
                            onClick={() => setPaymentInvoice(inv)}
                            style={{
                              padding: '6px 10px',
                              backgroundColor: '#ECFDF5',
                              color: '#059669',
                              border: '1px solid #A7F3D0',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            + {isBengali ? 'জমা' : 'Pay'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {showBuilder && (
        <SalesInvoiceBuilder
          businessId={businessId}
          isBengali={isBengali}
          onClose={() => setShowBuilder(false)}
          onSuccess={handleInvoiceCreated}
        />
      )}

      {selectedInvoice && (
        <SalesInvoiceDetailsModal
          businessId={businessId}
          businessName={businessName}
          invoice={selectedInvoice}
          isBengali={isBengali}
          onClose={() => setSelectedInvoice(null)}
          onInvoiceUpdated={handleInvoiceUpdated}
        />
      )}

      {paymentInvoice && (
        <RecordCustomerPaymentModal
          businessId={businessId}
          invoice={paymentInvoice}
          isBengali={isBengali}
          onClose={() => setPaymentInvoice(null)}
          onSuccess={handleInvoiceUpdated}
        />
      )}

      {printInvoice && (
        <InvoicePrintLayout
          invoice={printInvoice}
          type="SALES"
          businessName={businessName}
          isBengali={isBengali}
          onClose={() => setPrintInvoice(null)}
        />
      )}
    </div>
  );
};
