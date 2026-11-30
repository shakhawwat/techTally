import React, { useState } from 'react';
import { khataService } from '../services/khataService';
import { parseToPoisha } from '../utils/money';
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

export const OpeningBalanceModal: React.FC<Props> = ({
  businessId,
  lang,
  contacts,
  selectedContact,
  onClose,
  onSuccess,
}) => {
  const t = translations[lang];
  const safeContacts = Array.isArray(contacts) ? contacts : [];

  const [contactId, setContactId] = useState(selectedContact?.id || safeContacts[0]?.id || '');
  const activeContact = safeContacts.find((c) => c.id === contactId);

  const [balanceType, setBalanceType] = useState<'RECEIVABLE' | 'PAYABLE'>(
    activeContact?.contactType === 'SUPPLIER' ? 'PAYABLE' : 'RECEIVABLE'
  );
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId) {
      setError(lang === 'bn' ? 'কন্টাক্ট নির্বাচন করুন' : 'Select a contact');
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
      const res = await khataService.recordOpeningBalance(businessId, {
        contactId,
        balanceType,
        amountMinor,
        date: date ? new Date(date).toISOString() : undefined,
        notes: notes.trim() || undefined,
      });

      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to record opening balance');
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
          <h3 className="khata-modal-title" style={{ color: '#0284c7' }}>
            {t.khataOpeningBalanceBtn}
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
            <label className="khata-label">{t.khataContactName} *</label>
            <select
              value={contactId}
              onChange={(e) => {
                setContactId(e.target.value);
                const c = contacts.find((item) => item.id === e.target.value);
                if (c?.contactType === 'SUPPLIER') setBalanceType('PAYABLE');
                else setBalanceType('RECEIVABLE');
              }}
              className="khata-select"
              required
            >
              {safeContacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.contactType})
                </option>
              ))}
            </select>
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataBalanceType}</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setBalanceType('RECEIVABLE')}
                className={`khata-segmented-btn ${balanceType === 'RECEIVABLE' ? 'active' : ''}`}
                style={balanceType === 'RECEIVABLE' ? { borderColor: '#F97316', background: '#FFF7ED', color: '#C2410C' } : {}}
              >
                {t.khataBalanceTypeReceivable}
              </button>
              <button
                type="button"
                onClick={() => setBalanceType('PAYABLE')}
                className={`khata-segmented-btn ${balanceType === 'PAYABLE' ? 'active' : ''}`}
                style={balanceType === 'PAYABLE' ? { borderColor: '#3B82F6', background: '#EFF6FF', color: '#1D4ED8' } : {}}
              >
                {t.khataBalanceTypePayable}
              </button>
            </div>
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataAmount} *</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '10px', fontSize: '1.1rem', fontWeight: 700, color: '#16C2FF' }}>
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
            <label className="khata-label">{t.khataDate}</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="khata-input"
            />
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataNotes}</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="পূর্ববর্তী খাতার প্রারম্ভিক বাকি"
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
            >
              {isSubmitting ? t.loading : t.khataOpeningBalanceBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
