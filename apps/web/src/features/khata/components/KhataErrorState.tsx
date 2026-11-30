import React from 'react';
import { translations, Language } from '../../../core/i18n';

export interface KhataErrorStateProps {
  error: string;
  lang: Language;
  onRetry: () => void;
}

export const KhataErrorState: React.FC<KhataErrorStateProps> = ({
  error,
  lang,
  onRetry,
}) => {
  const t = translations[lang];

  return (
    <div className="khata-error-state" data-testid="khata-error-state" role="alert">
      <span style={{ fontSize: '1.75rem' }} aria-hidden="true">
        ⚠️
      </span>
      <div className="khata-error-title">
        {lang === 'bn' ? 'তথ্য লোড করতে সমস্যা হয়েছে' : 'Failed to Load Ledger'}
      </div>
      <div className="khata-error-desc">{error}</div>
      <button
        type="button"
        onClick={onRetry}
        className="khata-primary-btn"
        style={{ marginTop: '8px' }}
      >
        {t.khataRetryBtn || (lang === 'bn' ? 'পুনরায় চেষ্টা করুন' : 'Try Again')}
      </button>
    </div>
  );
};
