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

export const SupplierPaymentModal: React.FC<Props> = ({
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
  const activeSupplier = supplierList.find((c) => c.id === contactId);

  const [amountStr, setAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK'>('CASH');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId || !activeSupplier) {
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

    // Client-side Overpayment check:
    if (amountMinor > activeSupplier.payableDueMinor) {
      setError(t.khataSupplierOverpaymentError);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await khataService.recordSupplierPayment(businessId, {
        contactId,
        amountMinor,
        paymentMethod,
        date: date ? new Date(date).toISOString() : undefined,
        reference: reference.trim() || undefined,
        description: description.trim() || undefined,
      });

      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to record supplier payment');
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
          <h3 className="khata-modal-title" style={{ color: '#4F46E5' }}>
            {t.khataSupplierPaymentBtn}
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
            {activeSupplier && (
              <p style={{ marginTop: '4px', fontSize: '0.75rem', fontWeight: 600, color: '#4F46E5' }}>
                {t.khataOutstandingPayable}: {formatPoisha(activeSupplier.payableDueMinor, { isBengali: isBn })}
              </p>
            )}
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataAmount} *</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '10px', fontSize: '1.1rem', fontWeight: 700, color: '#6366F1' }}>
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
                style={paymentMethod === 'CASH' ? { borderColor: '#6366F1', background: '#EEF2FF', color: '#4338CA' } : {}}
              >
                {t.khataCash}
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('BANK')}
                className={`khata-segmented-btn ${paymentMethod === 'BANK' ? 'active' : ''}`}
                style={paymentMethod === 'BANK' ? { borderColor: '#6366F1', background: '#EEF2FF', color: '#4338CA' } : {}}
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
                placeholder="ভাউচার নং"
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
              placeholder="পরিশোধের বিবরণ বা মন্তব্য"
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
              style={{ background: '#4F46E5' }}
            >
              {isSubmitting ? t.loading : t.khataSupplierPaymentBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
