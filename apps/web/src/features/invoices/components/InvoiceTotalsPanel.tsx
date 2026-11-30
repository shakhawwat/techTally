import React from 'react';
import { formatPoisha } from '../../khata/utils/money';

interface InvoiceTotalsPanelProps {
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidMinor: number;
  outstandingMinor: number;
  isBengali?: boolean;
}

export const InvoiceTotalsPanel: React.FC<InvoiceTotalsPanelProps> = ({
  subtotalMinor,
  discountMinor,
  taxMinor,
  totalMinor,
  paidMinor,
  outstandingMinor,
  isBengali = true,
}) => {
  return (
    <div
      style={{
        backgroundColor: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '16px',
        width: '100%',
        maxWidth: '360px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#475569' }}>
        <span>{isBengali ? 'সাবটোটাল' : 'Subtotal'}:</span>
        <span style={{ fontWeight: 600 }}>{formatPoisha(subtotalMinor, { isBengali })}</span>
      </div>

      {discountMinor > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#059669' }}>
          <span>{isBengali ? 'ছাড়' : 'Discount'}:</span>
          <span style={{ fontWeight: 600 }}>- {formatPoisha(discountMinor, { isBengali })}</span>
        </div>
      )}

      {taxMinor > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#475569' }}>
          <span>{isBengali ? 'ভ্যাট / ট্যাক্স' : 'Tax / VAT'}:</span>
          <span style={{ fontWeight: 600 }}>+ {formatPoisha(taxMinor, { isBengali })}</span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '1rem',
          fontWeight: 700,
          color: '#0F172A',
          borderTop: '1px solid #CBD5E1',
          paddingTop: '8px',
          marginTop: '4px',
        }}
      >
        <span>{isBengali ? 'সর্বমোট' : 'Total Amount'}:</span>
        <span>{formatPoisha(totalMinor, { isBengali })}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#059669' }}>
        <span>{isBengali ? 'পরিশোধিত' : 'Paid Amount'}:</span>
        <span style={{ fontWeight: 600 }}>{formatPoisha(paidMinor, { isBengali })}</span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.95rem',
          fontWeight: 700,
          color: outstandingMinor > 0 ? '#DC2626' : '#059669',
          borderTop: '1px dashed #CBD5E1',
          paddingTop: '8px',
        }}
      >
        <span>{isBengali ? 'বকেয়া পাওনা' : 'Balance Due'}:</span>
        <span>{formatPoisha(outstandingMinor, { isBengali })}</span>
      </div>
    </div>
  );
};
