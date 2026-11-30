import React from 'react';
import { translations, Language } from '../../../core/i18n';

export interface KhataLoadingStateProps {
  lang: Language;
}

export const KhataLoadingState: React.FC<KhataLoadingStateProps> = ({ lang }) => {
  const t = translations[lang];

  return (
    <div className="khata-loading-state" data-testid="khata-loading-state">
      <div className="khata-spinner" aria-hidden="true" />
      <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{t.loading}</span>
    </div>
  );
};
