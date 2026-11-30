import React from 'react';

interface InventorySummaryCardProps {
  title: string;
  value: string;
  subtitle?: string;
  type: 'products' | 'valuation' | 'low_stock' | 'out_of_stock';
  onClick?: () => void;
}

export const InventorySummaryCard: React.FC<InventorySummaryCardProps> = ({
  title,
  value,
  subtitle,
  type,
  onClick,
}) => {
  const getTheme = () => {
    switch (type) {
      case 'products':
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#16C2FF',
          badgeBg: 'rgba(22, 194, 255, 0.1)',
          badgeColor: '#0284C7',
          icon: '📦',
        };
      case 'valuation':
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#10B981',
          badgeBg: 'rgba(16, 185, 129, 0.1)',
          badgeColor: '#059669',
          icon: '💰',
        };
      case 'low_stock':
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#F59E0B',
          badgeBg: 'rgba(245, 158, 11, 0.1)',
          badgeColor: '#D97706',
          icon: '⚠️',
        };
      case 'out_of_stock':
      default:
        return {
          bg: '#FFFFFF',
          border: '1px solid #E2E8F0',
          accent: '#EF4444',
          badgeBg: 'rgba(239, 68, 68, 0.1)',
          badgeColor: '#DC2626',
          icon: '🚨',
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
        borderRadius: '14px',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        minHeight: '110px',
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.06)';
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.04)';
        }
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748B' }}>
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
            fontSize: '1rem',
          }}
        >
          {theme.icon}
        </div>
      </div>

      <div>
        <div
          style={{
            fontSize: '1.45rem',
            fontWeight: 800,
            color: '#0F172A',
            letterSpacing: '-0.02em',
          }}
        >
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '0.75rem', color: theme.badgeColor, marginTop: '4px', fontWeight: 500 }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
