import React, { useState, useEffect } from 'react';
import { ConnectivityService } from '../connectivityService';
import type { ConnectivityStatus } from '../offlineTypes';
import { useLanguage } from '../../../context/LanguageContext';

interface OfflineStatusBannerProps {
  lastSyncAt?: number | null;
  onRefresh?: () => void;
  compact?: boolean;
}

export const OfflineStatusBanner: React.FC<OfflineStatusBannerProps> = ({
  lastSyncAt,
  onRefresh,
  compact = false,
}) => {
  const [status, setStatus] = useState<ConnectivityStatus>(() =>
    ConnectivityService.getInstance().getStatus()
  );
  const { t, language } = useLanguage();

  useEffect(() => {
    const unsub = ConnectivityService.getInstance().subscribe((newStatus) => {
      setStatus(newStatus);
    });
    return unsub;
  }, []);

  if (status === 'online' && !lastSyncAt) {
    return null;
  }

  const isOffline = status === 'offline' || status === 'backendUnavailable';

  if (!isOffline && !compact) {
    return null;
  }

  const formatTimestamp = (ts: number): string => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString(language === 'bn' ? 'bn-BD' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  if (isOffline) {
    if (compact) {
      return (
        <span
          data-testid="offline-status-pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#FEF2F2',
            color: '#DC2626',
            border: '1px solid #FCA5A5',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '11px',
            fontWeight: 600,
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#DC2626' }} />
          {t('offlineMode')}
        </span>
      );
    }

    return (
      <div
        data-testid="offline-status-banner"
        style={{
          width: '100%',
          backgroundColor: '#FEF2F2',
          borderBottom: '1px solid #FCA5A5',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#991B1B',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '14px' }}>📡</span>
          <div>
            <strong style={{ color: '#DC2626' }}>{t('offlineMode')}</strong>
            <span style={{ marginLeft: '8px', color: '#7F1D1D' }}>
              {t('offlineSnapshotOutdated')}
            </span>
            {lastSyncAt && (
              <span style={{ marginLeft: '8px', color: '#64748B' }}>
                ({t('lastUpdated')}: {formatTimestamp(lastSyncAt)})
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => {
            ConnectivityService.getInstance().checkReachability();
            if (onRefresh) onRefresh();
          }}
          data-testid="offline-retry-btn"
          style={{
            background: '#FFFFFF',
            border: '1px solid #FCA5A5',
            borderRadius: '4px',
            padding: '4px 10px',
            fontSize: '11px',
            fontWeight: 600,
            color: '#DC2626',
            cursor: 'pointer',
          }}
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  // Online with last updated info in compact mode
  if (compact && lastSyncAt) {
    return (
      <span
        data-testid="last-synced-pill"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '11px',
          color: '#64748B',
        }}
      >
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10B981' }} />
        {t('lastUpdated')}: {formatTimestamp(lastSyncAt)}
      </span>
    );
  }

  return null;
};
