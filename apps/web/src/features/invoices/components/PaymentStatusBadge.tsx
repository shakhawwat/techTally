import React from 'react';
import { InvoicePaymentStatus } from '../types/invoice.types';

interface PaymentStatusBadgeProps {
  status: InvoicePaymentStatus;
  isBengali?: boolean;
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({ status, isBengali = true }) => {
  let label: string = status;
  let bg = '#F1F5F9';
  let color = '#475569';
  let border = '#CBD5E1';

  switch (status) {
    case InvoicePaymentStatus.PAID:
      label = isBengali ? 'পরিশোধিত' : 'PAID';
      bg = '#ECFDF5';
      color = '#059669';
      border = '#A7F3D0';
      break;
    case InvoicePaymentStatus.PARTIALLY_PAID:
      label = isBengali ? 'আংশিক পরিশোধ' : 'PARTIALLY PAID';
      bg = '#EFF6FF';
      color = '#2563EB';
      border = '#BFDBFE';
      break;
    case InvoicePaymentStatus.UNPAID:
      label = isBengali ? 'বকেয়া' : 'UNPAID';
      bg = '#FEF2F2';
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
