import React, { useState } from 'react';
import { khataService } from '../services/khataService';
import type { KhataStatementEntryPublic } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';

interface Props {
  businessId: string;
  lang: Language;
  entry: KhataStatementEntryPublic;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReverseTransactionModal: React.FC<Props> = ({
  businessId,
  lang,
  entry,
  onClose,
  onSuccess,
}) => {
  const t = translations[lang];
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError(lang === 'bn' ? 'বাতিল করার কারণ উল্লেখ করুন' : 'Provide a reason for reversal');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await khataService.reverseTransaction(businessId, {
        transactionId: entry.id,
        reason: reason.trim(),
      });

      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to reverse transaction');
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
          <h3 className="khata-modal-title" style={{ color: '#DC2626' }}>
            {t.khataReversalTitle}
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
          <p style={{ fontSize: '0.8125rem', color: '#64748B', lineHeight: 1.5 }}>
            {t.khataReversalConfirm}
          </p>

          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px', fontSize: '0.8125rem' }}>
            <span style={{ fontWeight: 700, color: '#0F172A' }}>আইডি:</span> {entry.id}
            <br />
            <span style={{ fontWeight: 700, color: '#0F172A' }}>বিবরণ:</span> {entry.description || entry.transactionType}
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataReversalReason} *</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: ভুল এন্ট্রি সংশোধন' : 'e.g. Incorrect entry corrected'}
              className="khata-input"
              required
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
              style={{ background: '#DC2626' }}
            >
              {isSubmitting ? t.loading : t.khataReversalBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
