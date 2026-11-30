import React, { useState, useEffect } from 'react';
import { khataService } from '../services/khataService';
import { formatPoisha } from '../utils/money';
import type { ContactPublic, ContactStatementPublic, KhataStatementEntryPublic } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';
import { CreditSaleModal } from './CreditSaleModal';
import { CustomerCollectionModal } from './CustomerCollectionModal';
import { CreditPurchaseModal } from './CreditPurchaseModal';
import { SupplierPaymentModal } from './SupplierPaymentModal';
import { OpeningBalanceModal } from './OpeningBalanceModal';
import { ReverseTransactionModal } from './ReverseTransactionModal';
import { AddContactModal } from './AddContactModal';

interface Props {
  businessId: string;
  lang: Language;
  contact: ContactPublic;
  contacts: ContactPublic[];
  onBack: () => void;
  onRefresh: () => void;
}

export const ContactDetailView: React.FC<Props> = ({
  businessId,
  lang,
  contact,
  contacts,
  onBack,
  onRefresh,
}) => {
  const t = translations[lang];
  const isBn = lang === 'bn';

  const [statement, setStatement] = useState<ContactStatementPublic | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [activeModal, setActiveModal] = useState<
    'SALE' | 'COLLECTION' | 'PURCHASE' | 'PAYMENT' | 'OPENING' | 'EDIT' | 'REVERSE' | null
  >(null);
  const [selectedEntry, setSelectedEntry] = useState<KhataStatementEntryPublic | null>(null);

  const fetchStatement = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await khataService.getContactStatement(businessId, contact.id);
      if (res.success && res.data) {
        setStatement(res.data);
      } else {
        setError(res.error?.message || 'Failed to fetch statement');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatement();
  }, [businessId, contact.id]);

  const handleModalSuccess = () => {
    setActiveModal(null);
    setSelectedEntry(null);
    fetchStatement();
    onRefresh();
  };

  return (
    <div className="khata-container" data-testid="contact-detail-view">
      {/* Top Header & Breadcrumb */}
      <div className="khata-header" style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '16px' }}>
        <div className="khata-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              type="button"
              onClick={onBack}
              className="khata-secondary-btn"
              style={{ padding: '8px 14px', fontSize: '1.1rem', lineHeight: 1 }}
              title="Back to contacts list"
            >
              &larr;
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 className="khata-title" style={{ fontSize: '1.35rem' }}>{contact.name}</h2>
                <span className={`khata-badge ${
                  contact.contactType === 'CUSTOMER'
                    ? 'khata-badge-customer'
                    : contact.contactType === 'SUPPLIER'
                    ? 'khata-badge-supplier'
                    : 'khata-badge-both'
                }`}>
                  {contact.contactType}
                </span>
              </div>
              <p className="khata-subtitle">
                {contact.phone || (isBn ? 'ফোন নম্বর নেই' : 'No phone')} • {contact.address || (isBn ? 'ঠিকানা নেই' : 'No address')}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setActiveModal('EDIT')}
              className="khata-secondary-btn"
            >
              {isBn ? 'তথ্য পরিবর্তন' : 'Edit Contact'}
            </button>
            <button
              type="button"
              onClick={fetchStatement}
              className="khata-secondary-btn"
            >
              {isBn ? 'রিফ্রেশ' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {/* NON-NETTING ISOLATION: Receivable Due and Payable Due displayed separately */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {(contact.contactType === 'CUSTOMER' || contact.contactType === 'BOTH') && (
          <div className="khata-card khata-card-receivable">
            <div className="khata-card-header">
              <div>
                <p className="khata-card-label">
                  {t.khataReceivableDue} ({isBn ? 'কাস্টমার আপনাকে দেবে' : 'Customer owes you'})
                </p>
                <div className="khata-card-amount" style={{ fontSize: '1.75rem', marginTop: '6px' }}>
                  {formatPoisha(contact.receivableDueMinor, { isBengali: isBn })}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setActiveModal('SALE')}
                  className="khata-action-btn khata-btn-sale"
                  style={{ padding: '8px 12px', fontSize: '0.75rem' }}
                >
                  + {t.khataCreditSaleBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('COLLECTION')}
                  className="khata-action-btn khata-btn-collection"
                  style={{ padding: '8px 12px', fontSize: '0.75rem' }}
                >
                  + {t.khataCustomerPaymentBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {(contact.contactType === 'SUPPLIER' || contact.contactType === 'BOTH') && (
          <div className="khata-card khata-card-payable">
            <div className="khata-card-header">
              <div>
                <p className="khata-card-label">
                  {t.khataPayableDue} ({isBn ? 'আপনি সাপ্লায়ারকে দেবেন' : 'You owe supplier'})
                </p>
                <div className="khata-card-amount" style={{ fontSize: '1.75rem', marginTop: '6px' }}>
                  {formatPoisha(contact.payableDueMinor, { isBengali: isBn })}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setActiveModal('PURCHASE')}
                  className="khata-action-btn khata-btn-purchase"
                  style={{ padding: '8px 12px', fontSize: '0.75rem' }}
                >
                  + {t.khataCreditPurchaseBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('PAYMENT')}
                  className="khata-action-btn khata-btn-payment"
                  style={{ padding: '8px 12px', fontSize: '0.75rem' }}
                >
                  + {t.khataSupplierPaymentBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Statement Summary Card */}
      {statement && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '16px', textAlign: 'center' }}>
          <div>
            <p style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>{t.khataOpeningBalance}</p>
            <p style={{ marginTop: '4px', fontSize: '0.9375rem', fontWeight: 800, color: '#0F172A' }}>
              {formatPoisha(statement.openingBalanceMinor, { isBengali: isBn })}
            </p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>{t.khataTotalDebit}</p>
            <p style={{ marginTop: '4px', fontSize: '0.9375rem', fontWeight: 800, color: '#DC2626' }}>
              +{formatPoisha(statement.totalDebitsMinor, { isBengali: isBn })}
            </p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>{t.khataTotalCredit}</p>
            <p style={{ marginTop: '4px', fontSize: '0.9375rem', fontWeight: 800, color: '#059669' }}>
              -{formatPoisha(statement.totalCreditsMinor, { isBengali: isBn })}
            </p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>{t.khataClosingBalance}</p>
            <p style={{ marginTop: '4px', fontSize: '0.9375rem', fontWeight: 800, color: '#0284c7' }}>
              {formatPoisha(statement.closingBalanceMinor, { isBengali: isBn })}
            </p>
          </div>
        </div>
      )}

      {/* Ledger Entries Table */}
      <div className="khata-directory-section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC' }}>
          <h4 style={{ fontWeight: 800, fontSize: '0.875rem', color: '#0F172A' }}>
            {isBn ? 'হিসাব বিবরণী (লেজার স্টেটমেন্ট)' : 'Account Statement (Ledger)'}
          </h4>
          <button
            type="button"
            onClick={() => setActiveModal('OPENING')}
            style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284c7', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            + {t.khataOpeningBalanceBtn}
          </button>
        </div>

        {isLoading ? (
          <div className="khata-loading-state">{t.loading}</div>
        ) : error ? (
          <div className="khata-error-state">{error}</div>
        ) : !statement || !Array.isArray(statement.entries) || statement.entries.length === 0 ? (
          <div style={{ padding: '36px', textAlign: 'center', color: '#94A3B8', fontSize: '0.875rem' }}>
            {t.khataEmptyStatement}
          </div>
        ) : (
          <div className="khata-table-container">
            <table className="khata-table">
              <thead>
                <tr>
                  <th>{t.khataDate}</th>
                  <th>{t.khataReference}</th>
                  <th>{t.khataDescription}</th>
                  <th className="text-right" style={{ color: '#DC2626' }}>{t.khataDebit}</th>
                  <th className="text-right" style={{ color: '#059669' }}>{t.khataCredit}</th>
                  <th className="text-right">{t.khataRunningBalance}</th>
                  <th className="text-center">{t.khataAction}</th>
                </tr>
              </thead>
              <tbody>
                {(Array.isArray(statement.entries) ? statement.entries : []).map((entry) => {
                  const isReversal = entry.isReversed;
                  return (
                    <tr
                      key={entry.id}
                      className="khata-table-row"
                      style={isReversal ? { background: '#FFF1F2', opacity: 0.65, textDecoration: 'line-through' } : {}}
                    >
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {new Date(entry.date).toLocaleDateString()}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontFamily: 'monospace', fontSize: '0.75rem', color: '#64748B' }}>
                        {entry.reference || '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 600 }}>{entry.description || entry.transactionType}</span>
                          {isReversal && (
                            <span style={{ textDecoration: 'none', background: '#FEE2E2', color: '#DC2626', padding: '2px 6px', borderRadius: '4px', fontSize: '0.625rem', fontWeight: 800 }}>
                              {isBn ? 'বাতিল' : 'Reversed'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-right" style={{ fontWeight: 800, color: '#DC2626', whiteSpace: 'nowrap' }}>
                        {entry.debitMinor > 0
                          ? `+${formatPoisha(entry.debitMinor, { isBengali: isBn })}`
                          : '—'}
                      </td>
                      <td className="text-right" style={{ fontWeight: 800, color: '#059669', whiteSpace: 'nowrap' }}>
                        {entry.creditMinor > 0
                          ? `-${formatPoisha(entry.creditMinor, { isBengali: isBn })}`
                          : '—'}
                      </td>
                      <td className="text-right" style={{ fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                        {formatPoisha(entry.runningBalanceMinor, { isBengali: isBn })}
                      </td>
                      <td className="text-center" style={{ textDecoration: 'none' }}>
                        {!isReversal && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEntry(entry);
                              setActiveModal('REVERSE');
                            }}
                            style={{ color: '#DC2626', fontSize: '0.75rem', fontWeight: 700, padding: '4px 8px', borderRadius: '6px', background: '#FEF2F2', border: 'none', cursor: 'pointer' }}
                          >
                            {isBn ? 'বাতিল' : 'Reverse'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals rendering */}
      {activeModal === 'SALE' && (
        <CreditSaleModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          selectedContact={contact}
          onClose={() => setActiveModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {activeModal === 'COLLECTION' && (
        <CustomerCollectionModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          selectedContact={contact}
          onClose={() => setActiveModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {activeModal === 'PURCHASE' && (
        <CreditPurchaseModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          selectedContact={contact}
          onClose={() => setActiveModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {activeModal === 'PAYMENT' && (
        <SupplierPaymentModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          selectedContact={contact}
          onClose={() => setActiveModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {activeModal === 'OPENING' && (
        <OpeningBalanceModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          selectedContact={contact}
          onClose={() => setActiveModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {activeModal === 'EDIT' && (
        <AddContactModal
          businessId={businessId}
          lang={lang}
          contact={contact}
          onClose={() => setActiveModal(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {activeModal === 'REVERSE' && selectedEntry && (
        <ReverseTransactionModal
          businessId={businessId}
          lang={lang}
          entry={selectedEntry}
          onClose={() => {
            setActiveModal(null);
            setSelectedEntry(null);
          }}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
};
