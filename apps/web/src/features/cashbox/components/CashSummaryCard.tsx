import React from 'react';

interface CashSummaryCardProps {
  title: string;
  amountFormatted: string;
  subtitle?: string;
  type: 'balance' | 'inflow' | 'outflow' | 'net';
  onClick?: () => void;
}

export const CashSummaryCard: React.FC<CashSummaryCardProps> = ({
  title,
  amountFormatted,
  subtitle,
  type,
  onClick,
}) => {
  const getTheme = () => {
    switch (type) {
      case 'balance':
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#16C2FF',
          badgeBg: 'rgba(22, 194, 255, 0.1)',
          badgeColor: '#0284C7',
          icon: '💵',
        };
      case 'inflow':
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#10B981',
          badgeBg: 'rgba(16, 185, 129, 0.1)',
          badgeColor: '#059669',
          icon: '📥',
        };
      case 'outflow':
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#EF4444',
          badgeBg: 'rgba(239, 68, 68, 0.1)',
          badgeColor: '#DC2626',
          icon: '📤',
        };
      case 'net':
      default:
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#6366F1',
          badgeBg: 'rgba(99, 102, 241, 0.1)',
          badgeColor: '#4F46E5',
          icon: '📊',
        };
    }
  };

  const theme = getTheme();

  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: theme.bg,
        border: theme.border,
        borderTop: `4px solid ${theme.accent}`,
        borderRadius: '16px',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#64748B' }}>
          {title}
        </span>
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            backgroundColor: theme.badgeBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
          }}
        >
          {theme.icon}
        </div>
      </div>

      <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em', marginBottom: '4px' }}>
        {amountFormatted}
      </div>

      {subtitle && (
        <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '4px' }}>
          {subtitle}
        </div>
      )}
    </div>
  );
};
