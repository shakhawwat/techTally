import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

interface OfflineReadOnlyNoticeProps {
  message?: string;
}

export const OfflineReadOnlyNotice: React.FC<OfflineReadOnlyNoticeProps> = ({ message }) => {
  const { t } = useLanguage();

  return (
    <div
      data-testid="offline-readonly-notice"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        backgroundColor: '#FFFBEB',
        border: '1px solid #FCD34D',
        color: '#92400E',
        borderRadius: '6px',
        padding: '8px 12px',
        fontSize: '12px',
        margin: '8px 0',
      }}
    >
      <span style={{ fontSize: '14px' }}>🔒</span>
      <span>
        {message || t('financialMutationBlockedOffline')}
      </span>
    </div>
  );
};
