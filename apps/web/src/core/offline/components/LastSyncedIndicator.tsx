import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

interface LastSyncedIndicatorProps {
  lastSyncAt: number | null | undefined;
  isStale?: boolean;
}

export const LastSyncedIndicator: React.FC<LastSyncedIndicatorProps> = ({ lastSyncAt, isStale = false }) => {
  const { t, language } = useLanguage();

  if (!lastSyncAt) return null;

  const d = new Date(lastSyncAt);
  const formatted = d.toLocaleTimeString(language === 'bn' ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      data-testid="last-synced-indicator"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '11px',
        color: isStale ? '#B45309' : '#64748B',
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: isStale ? '#F59E0B' : '#10B981',
        }}
      />
      <span>
        {t('lastUpdated')}: {formatted}
      </span>
      {isStale && (
        <span style={{ fontStyle: 'italic', color: '#D97706' }}>
          ({t('offlineSnapshotOutdated')})
        </span>
      )}
    </div>
  );
};
