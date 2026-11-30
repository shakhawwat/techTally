import React, { useState } from 'react';
import type { ProductPublic, OpeningStockInput } from '../types/inventory.types';

interface OpeningStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: OpeningStockInput) => Promise<any>;
  products: ProductPublic[];
  isBengali: boolean;
}

export const OpeningStockModal: React.FC<OpeningStockModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  products,
  isBengali,
}) => {
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const qtyNum = parseFloat(quantity || '0');
  const costNum = parseFloat(unitCost || '0');
  const totalValueBdt = !isNaN(qtyNum) && !isNaN(costNum) && qtyNum > 0 && costNum >= 0
    ? (qtyNum * costNum).toFixed(2)
    : '0.00';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedProductId) {
      setError(isBengali ? 'পণ্য নির্বাচন করুন।' : 'Please select a product.');
      return;
    }
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setError(isBengali ? 'সঠিক প্রারম্ভিক স্টক সংখ্যা দিন।' : 'Enter a valid positive quantity.');
      return;
    }
    if (isNaN(costNum) || costNum < 0) {
      setError(isBengali ? 'সঠিক ক্রয়মূল্য দিন।' : 'Enter a valid unit acquisition cost.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        productPublicId: selectedProductId,
        quantity: qtyNum,
        unit: selectedProduct?.unit || 'PIECE',
        unitCostMinor: Math.round(costNum * 100),
        description: description.trim() || undefined
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record opening stock');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '500px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A', fontWeight: 700 }}>
              {isBengali ? 'প্রারম্ভিক স্টক এন্ট্রি' : 'Opening Stock Entry'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>
              {isBengali ? 'পূর্ববর্তী স্টক হিসাব যুক্ত করুন' : 'Record existing stock and initial asset valuation'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#94A3B8', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {error && (
            <div
              style={{
                backgroundColor: '#FEE2E2',
                border: '1px solid #FCA5A5',
                color: '#DC2626',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '0.85rem',
              }}
            >
              {error}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              {isBengali ? 'পণ্য নির্বাচন করুন*' : 'Select Product*'}
            </label>
            <select
              required
              value={selectedProductId}
              onChange={(e) => {
                const pId = e.target.value;
                setSelectedProductId(pId);
                const found = products.find((p) => p.id === pId);
                if (found && found.purchasePriceMinor > 0) {
                  setUnitCost((found.purchasePriceMinor / 100).toFixed(2));
                }
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.9rem',
                backgroundColor: '#FFFFFF',
                boxSizing: 'border-box',
              }}
            >
              <option value="">{isBengali ? '-- পণ্য সিলেক্ট করুন --' : '-- Select Product --'}</option>
              {products
                .filter((p) => p.trackInventory && p.status === 'ACTIVE')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.nameBn ? `(${p.nameBn})` : ''} — {p.sku} [বর্তমান: {p.currentStockQuantity ?? 0} {p.unit}]
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {isBengali ? 'প্রারম্ভিক পরিমাণ*' : 'Opening Quantity*'}
              </label>
              <input
                type="number"
                step="any"
                min="0.001"
                required
                placeholder="100"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
              {selectedProduct && (
                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBengali ? `একক: ${selectedProduct.unit}` : `Unit: ${selectedProduct.unit}`}
                </span>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {isBengali ? 'একক ক্রয়মূল্য (৳)*' : 'Unit Cost (BDT)*'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="50.00"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Real-time calculated valuation impact */}
          <div
            style={{
              backgroundColor: 'rgba(22, 194, 255, 0.08)',
              border: '1px solid rgba(22, 194, 255, 0.25)',
              borderRadius: '10px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: '#0369A1', fontWeight: 600 }}>
                {isBengali ? 'মোট প্রারম্ভিক স্টক মূল্য (মূলধন)' : 'Total Opening Valuation (Equity)'}
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                ৳{totalValueBdt}
              </div>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#0284C7', textAlign: 'right' }}>
              <div>DR Inventory (1200)</div>
              <div>CR Opening Equity (3900)</div>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              {isBengali ? 'বিবরণ / নোট' : 'Description / Notes'}
            </label>
            <input
              type="text"
              placeholder={isBengali ? 'যেমন: দোকান খোলার সময়ের স্টক' : 'e.g. Migration opening count'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.9rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div
            style={{
              paddingTop: '12px',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#475569',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              {isBengali ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#10B981',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? (isBengali ? 'যোগ হচ্ছে...' : 'Saving...') : (isBengali ? 'স্টক সংরক্ষণ করুন' : 'Record Opening Stock')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
