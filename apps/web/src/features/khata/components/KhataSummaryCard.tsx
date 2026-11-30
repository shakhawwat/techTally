import React from 'react';
import { formatPoisha } from '../utils/money';

export interface KhataSummaryCardProps {
  label: string;
  amountMinor: number;
  isBengali: boolean;
  count?: number;
  countLabel?: string;
  subtitle?: string;
  variant: 'receivable' | 'payable' | 'net';
}

export const KhataSummaryCard: React.FC<KhataSummaryCardProps> = ({
  label,
  amountMinor,
  isBengali,
  count,
  countLabel,
  subtitle,
  variant,
}) => {
  const isNet = variant === 'net';
  const isPositiveNet = amountMinor >= 0;

  const cardVariantClass =
    variant === 'receivable'
      ? 'khata-card-receivable'
      : variant === 'payable'
      ? 'khata-card-payable'
      : 'khata-card-net';

  return (
    <div className={`khata-card ${cardVariantClass}`} data-testid={`khata-summary-${variant}`}>
      <div className="khata-card-header">
        <span className="khata-card-label">{label}</span>
        {count !== undefined && (
          <span className="khata-card-pill">
            {count} {countLabel || ''}
          </span>
        )}
      </div>

      <div
        className={`khata-card-amount ${
          isNet ? (isPositiveNet ? 'amount-positive' : 'amount-negative') : ''
        }`}
      >
        {formatPoisha(amountMinor, { isBengali })}
      </div>

      {subtitle && <div className="khata-card-subtext">{subtitle}</div>}
    </div>
  );
};
