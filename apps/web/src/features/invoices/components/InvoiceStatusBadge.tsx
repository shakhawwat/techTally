import React from 'react';
import { InvoiceStatus } from '../types/invoice.types';

interface InvoiceStatusBadgeProps {
  status: InvoiceStatus;
  isBengali?: boolean;
}

export const InvoiceStatusBadge: React.FC<InvoiceStatusBadgeProps> = ({ status, isBengali = true }) => {
  let label: string = status;
  let bg = '#F1F5F9';
  let color = '#475569';
  let border = '#CBD5E1';

  switch (status) {
    case InvoiceStatus.ISSUED:
      label = isBengali ? 'ইস্যু করা' : 'ISSUED';
      bg = '#ECFDF5';
      color = '#059669';
      border = '#A7F3D0';
      break;
    case InvoiceStatus.DRAFT:
      label = isBengali ? 'খসড়া' : 'DRAFT';
      bg = '#FEF3C7';
      color = '#D97706';
      border = '#FDE68A';
      break;
    case InvoiceStatus.VOID:
      label = isBengali ? 'বাতিল' : 'VOID';
      bg = '#FEE2E2';
      color = '#DC2626';
      border = '#FECACA';
      break;
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 600,
        backgroundColor: bg,
        color: color,
        border: `1px solid ${border}`,
        textTransform: 'uppercase',
      }}
    >
      {label}
    </span>
  );
};
