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

export const CreditPurchaseModal: React.FC<Props> = ({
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
  const supplierList = safeContacts.filter((c) => c.contactType === 'SUPPLIER' || c.contactType === 'BOTH');

  const [contactId, setContactId] = useState(selectedContact?.id || supplierList[0]?.id || '');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId) {
      setError(lang === 'bn' ? 'সাপ্লায়ার নির্বাচন করুন' : 'Select a supplier');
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

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await khataService.recordCreditPurchase(businessId, {
        contactId,
        amountMinor,
        date: date ? new Date(date).toISOString() : undefined,
        reference: reference.trim() || undefined,
        description: description.trim() || undefined,
      });

      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to record credit purchase');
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
          <h3 className="khata-modal-title" style={{ color: '#2563EB' }}>
            {t.khataCreditPurchaseBtn}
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
            <label className="khata-label">{t.khataSuppliers} *</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="khata-select"
              required
            >
              {supplierList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({formatPoisha(c.payableDueMinor, { isBengali: isBn })})
                </option>
              ))}
            </select>
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataAmount} *</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '10px', fontSize: '1.1rem', fontWeight: 700, color: '#3B82F6' }}>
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
            <div className="khata-form-group">
              <label className="khata-label">{t.khataReference}</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="চালান নং"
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
              placeholder="ক্রয়ের বিবরণ বা মন্তব্য"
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
              style={{ background: '#2563EB' }}
            >
              {isSubmitting ? t.loading : t.khataCreditPurchaseBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
