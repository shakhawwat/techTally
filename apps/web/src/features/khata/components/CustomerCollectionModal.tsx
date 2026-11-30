import React, { useState } from 'react';
import { khataService } from '../services/khataService';
import { parseToPoisha, formatPoisha } from '../utils/money';
import type { ContactPublic } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';

interface Props {
  businessId: string;
  lang: Language;
  contacts: ContactPublic[];
  selectedContact?: ContactPublic | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const CustomerCollectionModal: React.FC<Props> = ({
  businessId,
  lang,
  contacts,
  selectedContact,
  onClose,
  onSuccess,
}) => {
  const t = translations[lang];
  const isBn = lang === 'bn';
  const safeContacts = Array.isArray(contacts) ? contacts : [];
  const customerList = safeContacts.filter((c) => c.contactType === 'CUSTOMER' || c.contactType === 'BOTH');

  const [contactId, setContactId] = useState(selectedContact?.id || customerList[0]?.id || '');
  const activeCustomer = customerList.find((c) => c.id === contactId);

  const [amountStr, setAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK'>('CASH');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId || !activeCustomer) {
      setError(lang === 'bn' ? 'কাস্টমার নির্বাচন করুন' : 'Select a customer');
      return;
    }

    let amountMinor: number;
    try {
      amountMinor = parseToPoisha(amountStr);
      if (amountMinor <= 0) throw new Error(lang === 'bn' ? 'টাকার পরিমাণ শূন্য হতে পারে না' : 'Amount must be positive');
    } catch (err: any) {
      setError(err.message || 'Invalid amount');
      return;
    }

    // Client-side Overpayment check:
    if (amountMinor > activeCustomer.receivableDueMinor) {
      setError(t.khataOverpaymentError);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await khataService.recordCustomerCollection(businessId, {
        contactId,
        amountMinor,
        paymentMethod,
        date: date ? new Date(date).toISOString() : undefined,
        reference: reference.trim() || undefined,
        description: description.trim() || undefined,
      });

      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to record collection');
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="khata-modal-backdrop">
      <div className="khata-modal-card">
        <div className="khata-modal-header">
          <h3 className="khata-modal-title" style={{ color: '#059669' }}>
            {t.khataCustomerPaymentBtn}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="khata-modal-close"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="khata-error-state" style={{ padding: '12px', fontSize: '0.8125rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="khata-form-group">
            <label className="khata-label">{t.khataCustomers} *</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="khata-select"
              required
            >
              {customerList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({formatPoisha(c.receivableDueMinor, { isBengali: isBn })})
                </option>
              ))}
            </select>
            {activeCustomer && (
              <p style={{ marginTop: '4px', fontSize: '0.75rem', fontWeight: 600, color: '#059669' }}>
                {t.khataOutstandingReceivable}: {formatPoisha(activeCustomer.receivableDueMinor, { isBengali: isBn })}
              </p>
            )}
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataAmount} *</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '10px', fontSize: '1.1rem', fontWeight: 700, color: '#10B981' }}>
                ৳
              </span>
              <input
                type="text"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="০.০০"
                className="khata-input"
                style={{ paddingLeft: '32px', fontSize: '1.125rem', fontWeight: 800 }}
                required
              />
            </div>
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataPaymentMethod}</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`khata-segmented-btn ${paymentMethod === 'CASH' ? 'active' : ''}`}
                style={paymentMethod === 'CASH' ? { borderColor: '#10B981', background: '#ECFDF5', color: '#047857' } : {}}
              >
                {t.khataCash}
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('BANK')}
                className={`khata-segmented-btn ${paymentMethod === 'BANK' ? 'active' : ''}`}
                style={paymentMethod === 'BANK' ? { borderColor: '#10B981', background: '#ECFDF5', color: '#047857' } : {}}
              >
                {t.khataBank}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
            <div className="khata-form-group">
              <label className="khata-label">{t.khataReference}</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="রসিদ নং"
                className="khata-input"
              />
            </div>
            <div className="khata-form-group">
              <label className="khata-label">{t.khataDate}</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="khata-input"
              />
            </div>
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataDescription}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="আদায়ের বিবরণ বা মন্তব্য"
              className="khata-textarea"
            />
          </div>

          <div className="khata-modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="khata-secondary-btn"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="khata-primary-btn"
              style={{ background: '#059669' }}
            >
              {isSubmitting ? t.loading : t.khataCustomerPaymentBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
