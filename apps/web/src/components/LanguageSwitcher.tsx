import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export const LanguageSwitcher: React.FC = () => {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      onClick={toggleLanguage}
      type="button"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: '20px',
        border: '1px solid var(--color-border)',
        backgroundColor: 'var(--color-surface)',
        fontSize: '0.875rem',
        fontWeight: 600,
        color: 'var(--color-text-primary)',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
      }}
      title="Switch Language"
    >
      <span style={{ fontSize: '1rem' }}>🌐</span>
      <span>{language === 'bn' ? 'English' : 'বাংলা'}</span>
    </button>
  );
};
