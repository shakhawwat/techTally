import React from 'react';

interface InventoryActionButtonsProps {
  onAddProduct: () => void;
  onOpeningStock: () => void;
  onStockAdjustment: () => void;
  onAddCategory: () => void;
  onBarcodeLookup: () => void;
  onViewMovements: () => void;
  isBengali: boolean;
}

export const InventoryActionButtons: React.FC<InventoryActionButtonsProps> = ({
  onAddProduct,
  onOpeningStock,
  onStockAdjustment,
  onAddCategory,
  onBarcodeLookup,
  onViewMovements,
  isBengali,
}) => {
  const actions = [
    {
      label: isBengali ? 'নতুন পণ্য যোগ' : 'Add Product',
      icon: '➕',
      color: '#16C2FF',
      bgColor: 'rgba(22, 194, 255, 0.1)',
      onClick: onAddProduct,
      primary: true,
    },
    {
      label: isBengali ? 'প্রারম্ভিক স্টক' : 'Opening Stock',
      icon: '📥',
      color: '#10B981',
      bgColor: 'rgba(16, 185, 129, 0.1)',
      onClick: onOpeningStock,
    },
    {
      label: isBengali ? 'স্টক সমন্বয়' : 'Stock Adjustment',
      icon: '⚖️',
      color: '#7C3AED',
      bgColor: 'rgba(124, 58, 237, 0.1)',
      onClick: onStockAdjustment,
    },
    {
      label: isBengali ? 'নতুন ক্যাটাগরি' : 'Add Category',
      icon: '🏷️',
      color: '#64748B',
      bgColor: 'rgba(100, 116, 139, 0.1)',
      onClick: onAddCategory,
    },
    {
      label: isBengali ? 'বারকোড স্ক্যান' : 'Barcode Lookup',
      icon: '🔍',
      color: '#0284C7',
      bgColor: 'rgba(2, 132, 199, 0.1)',
      onClick: onBarcodeLookup,
    },
    {
      label: isBengali ? 'স্টক মুভমেন্ট হিস্ট্রি' : 'Movement Ledger',
      icon: '📜',
      color: '#4F46E5',
      bgColor: 'rgba(79, 70, 229, 0.1)',
      onClick: onViewMovements,
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '12px',
        margin: '16px 0',
      }}
    >
      {actions.map((act, idx) => (
        <button
          key={idx}
          type="button"
          onClick={act.onClick}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: act.primary ? '#16C2FF' : '#FFFFFF',
            color: act.primary ? '#FFFFFF' : '#0F172A',
            border: act.primary ? 'none' : '1px solid #E2E8F0',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            boxShadow: act.primary ? '0 2px 8px rgba(22, 194, 255, 0.25)' : '0 1px 2px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            if (!act.primary) {
              e.currentTarget.style.backgroundColor = act.bgColor;
              e.currentTarget.style.borderColor = act.color;
            } else {
              e.currentTarget.style.opacity = '0.9';
            }
          }}
          onMouseLeave={(e) => {
            if (!act.primary) {
              e.currentTarget.style.backgroundColor = '#FFFFFF';
              e.currentTarget.style.borderColor = '#E2E8F0';
            } else {
              e.currentTarget.style.opacity = '1';
            }
          }}
        >
          <span style={{ fontSize: '1rem' }}>{act.icon}</span>
          <span>{act.label}</span>
        </button>
      ))}
    </div>
  );
};
