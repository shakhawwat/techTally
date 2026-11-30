import React from 'react';
import { translations, Language } from '../../../core/i18n';

export interface EmptyContactsStateProps {
  lang: Language;
  onAddContact: () => void;
}

export const EmptyContactsState: React.FC<EmptyContactsStateProps> = ({
  lang,
  onAddContact,
}) => {
  const t = translations[lang];

  return (
    <div className="khata-empty-state" data-testid="khata-empty-contacts">
      <div className="khata-empty-icon" aria-hidden="true">
        👥
      </div>
      <h4 className="khata-empty-title">
        {t.khataEmptyContactsHeader || 'এখনো কোনো কাস্টমার বা সাপ্লায়ার নেই'}
      </h4>
      <p className="khata-empty-desc">{t.khataEmptyContacts}</p>
      {t.khataEmptyContactsDesc && (
        <p style={{ fontSize: '0.8125rem', color: '#94A3B8', marginTop: '-12px', marginBottom: '20px', maxWidth: '440px' }}>
          {t.khataEmptyContactsDesc}
        </p>
      )}
      <button
        type="button"
        onClick={onAddContact}
        className="khata-primary-btn"
        data-testid="khata-empty-add-btn"
      >
        <span>{t.khataAddContactBtn}</span>
      </button>
    </div>
  );
};
