import React, { useState } from 'react';
import type { ProductPublic, StockAdjustmentInput } from '../types/inventory.types';
import { StockMovementType, StockAdjustmentReason } from '../types/inventory.types';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: StockAdjustmentInput) => Promise<any>;
  products: ProductPublic[];
  isBengali: boolean;
}

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  products,
  isBengali,
}) => {
  const [selectedProductId, setSelectedProductId] = useState('');
  const [movementType, setMovementType] = useState<
    StockMovementType.STOCK_ADJUSTMENT_IN | StockMovementType.STOCK_ADJUSTMENT_OUT
  >(StockMovementType.STOCK_ADJUSTMENT_OUT);
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<string>(StockAdjustmentReason.DAMAGED);
  const [customReason, setCustomReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const currentStock = selectedProduct?.currentStockQuantity ?? 0;
  const currentValuation = selectedProduct?.stockValuationMinor ?? 0;
  const averageCostMinor = currentStock > 0 ? Math.floor(currentValuation / currentStock) : selectedProduct?.purchasePriceMinor ?? 0;

  const qtyNum = parseFloat(quantity || '0');
  const isAdjustmentOut = movementType === StockMovementType.STOCK_ADJUSTMENT_OUT;
  const isInsufficientStock = isAdjustmentOut && qtyNum > currentStock;

  // Real-time valuation impact
  let valuationImpactBdt = '0.00';
  if (!isNaN(qtyNum) && qtyNum > 0) {
    if (isAdjustmentOut) {
      const deductionMinor = currentStock === qtyNum
        ? currentValuation
        : Math.floor((qtyNum * currentValuation) / (currentStock || 1));
      valuationImpactBdt = (deductionMinor / 100).toFixed(2);
    } else {
      const additionMinor = Math.round(qtyNum * averageCostMinor);
      valuationImpactBdt = (additionMinor / 100).toFixed(2);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedProductId) {
      setError(isBengali ? 'পণ্য নির্বাচন করুন।' : 'Please select a product.');
      return;
    }
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setError(isBengali ? 'সঠিক সমন্বয় সংখ্যা দিন।' : 'Enter a valid adjustment quantity.');
      return;
    }
    if (isInsufficientStock) {
      setError(
        isBengali
          ? `স্টকে পর্যাপ্ত মাল নেই। সর্বোচ্চ ${currentStock} ${selectedProduct?.unit} কমানো সম্ভব।`
          : `Insufficient stock on hand (${currentStock} ${selectedProduct?.unit}). Cannot deduct ${qtyNum}.`
      );
      return;
    }

    const finalReason = reason === 'OTHER' && customReason.trim() ? customReason.trim() : reason;

    setSubmitting(true);
    try {
      await onSubmit({
        productPublicId: selectedProductId,
        movementType,
        quantity: qtyNum,
        unit: selectedProduct?.unit || 'PIECE',
        reason: finalReason,
        notes: notes.trim() || undefined
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Stock adjustment failed');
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
          maxWidth: '520px',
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
              {isBengali ? 'স্টক সমন্বয় ও হিসাব সংশোধন' : 'Stock Adjustment'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>
              {isBengali ? 'নষ্ট, অপচয় বা গণনার গরমিল সমন্বয় করুন' : 'Correct physical count discrepancies or damaged inventory'}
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
              onChange={(e) => setSelectedProductId(e.target.value)}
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
                .filter((p) => p.trackInventory)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.nameBn ? `(${p.nameBn})` : ''} — {p.sku} (মজুদ: {p.currentStockQuantity ?? 0} {p.unit})
                  </option>
                ))}
            </select>
          </div>

          {selectedProduct && (
            <div
              style={{
                backgroundColor: '#F1F5F9',
                borderRadius: '8px',
                padding: '10px 14px',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.85rem',
              }}
            >
              <div>
                <span style={{ color: '#64748B' }}>{isBengali ? 'বর্তমান মজুদ:' : 'Current Stock:'} </span>
                <strong style={{ color: currentStock <= 0 ? '#DC2626' : '#0F172A' }}>
                  {currentStock} {selectedProduct.unit}
                </strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>{isBengali ? 'গড় ব্যয়মূল্য:' : 'Avg Cost:'} </span>
                <strong style={{ color: '#0F172A' }}>
                  ৳{(averageCostMinor / 100).toFixed(2)}
                </strong>
              </div>
            </div>
          )}

          {/* Adjustment Direction Toggle */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              {isBengali ? 'সমন্বয়ের ধরণ*' : 'Adjustment Type*'}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setMovementType(StockMovementType.STOCK_ADJUSTMENT_OUT)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: isAdjustmentOut ? '2px solid #EF4444' : '1px solid #CBD5E1',
                  backgroundColor: isAdjustmentOut ? 'rgba(239, 68, 68, 0.08)' : '#FFFFFF',
                  color: isAdjustmentOut ? '#DC2626' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <span>🔻</span>
                <span>{isBengali ? 'স্টক কমান (ঘাটতি/ক্ষতি)' : 'Reduce Stock (OUT)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMovementType(StockMovementType.STOCK_ADJUSTMENT_IN)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: !isAdjustmentOut ? '2px solid #10B981' : '1px solid #CBD5E1',
                  backgroundColor: !isAdjustmentOut ? 'rgba(16, 185, 129, 0.08)' : '#FFFFFF',
                  color: !isAdjustmentOut ? '#059669' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <span>🔺</span>
                <span>{isBengali ? 'স্টক বাড়ান (উদ্বৃত্ত)' : 'Increase Stock (IN)'}</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {isBengali ? 'সমন্বয়ের পরিমাণ*' : 'Adjustment Quantity*'}
              </label>
              <input
                type="number"
                step="any"
                min="0.001"
                required
                placeholder="10"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: isInsufficientStock ? '2px solid #EF4444' : '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
              {isInsufficientStock && (
                <div style={{ fontSize: '0.75rem', color: '#DC2626', marginTop: '2px', fontWeight: 600 }}>
                  {isBengali ? 'মজুদের চেয়ে বেশি কমানো যাবে না!' : 'Exceeds stock on hand!'}
                </div>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {isBengali ? 'কারণ (Reason)*' : 'Reason*'}
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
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
                {isAdjustmentOut ? (
                  <>
                    <option value={StockAdjustmentReason.DAMAGED}>{isBengali ? 'নষ্ট মাল (Damaged)' : 'Damaged Stock'}</option>
                    <option value={StockAdjustmentReason.LOST}>{isBengali ? 'হারিয়ে যাওয়া (Lost / Theft)' : 'Lost / Theft'}</option>
                    <option value={StockAdjustmentReason.COUNT_SHORTAGE}>{isBengali ? 'গণনায় কম (Shortage)' : 'Physical Count Shortage'}</option>
                    <option value={StockAdjustmentReason.EXPIRED}>{isBengali ? 'মেয়াদোত্তীর্ণ (Expired)' : 'Expired Stock'}</option>
                    <option value={StockAdjustmentReason.INTERNAL_USE}>{isBengali ? 'দোকানের কাজে ব্যবহার' : 'Internal Store Use'}</option>
                    <option value={StockAdjustmentReason.OTHER}>{isBengali ? 'অন্যান্য কারণ...' : 'Other Reason...'}</option>
                  </>
                ) : (
                  <>
                    <option value={StockAdjustmentReason.COUNT_SURPLUS}>{isBengali ? 'গণনায় বেশি (Surplus)' : 'Physical Count Surplus'}</option>
                    <option value="FOUND_STOCK">{isBengali ? 'খুঁজে পাওয়া মাল (Found)' : 'Found Stock'}</option>
                    <option value={StockAdjustmentReason.OTHER}>{isBengali ? 'অন্যান্য কারণ...' : 'Other Reason...'}</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {reason === 'OTHER' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {isBengali ? 'নির্দিষ্ট কারণ লিখুন*' : 'Specific Reason*'}
              </label>
              <input
                type="text"
                required
                placeholder={isBengali ? 'কারণ বিস্তারিত লিখুন' : 'Enter specific reason'}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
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
          )}

          {/* Valuation Preview */}
          <div
            style={{
              backgroundColor: isAdjustmentOut ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.06)',
              border: isAdjustmentOut ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: '10px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: isAdjustmentOut ? '#B91C1C' : '#047857', fontWeight: 600 }}>
                {isAdjustmentOut
                  ? isBengali
                    ? 'আর্থিক ক্ষতি / রাইট-অফ (WAC Valuation)'
                    : 'Financial Write-off Impact (WAC)'
                  : isBengali
                  ? 'স্টক সম্পদ মূল্য সংযোজন'
                  : 'Asset Valuation Increase'}
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                {isAdjustmentOut ? '-' : '+'}৳{valuationImpactBdt}
              </div>
            </div>
            <div style={{ fontSize: '0.75rem', color: isAdjustmentOut ? '#DC2626' : '#059669', textAlign: 'right' }}>
              {isAdjustmentOut ? (
                <>
                  <div>DR Expense (6000)</div>
                  <div>CR Inventory (1200)</div>
                </>
              ) : (
                <>
                  <div>DR Inventory (1200)</div>
                  <div>CR Expense Offset (6000)</div>
                </>
              )}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              {isBengali ? 'অতিরিক্ত মন্তব্য (ঐচ্ছিক)' : 'Additional Notes (Optional)'}
            </label>
            <input
              type="text"
              placeholder={isBengali ? 'অডিট বা রেফারেন্স নোট' : 'Audit reference or memo'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              disabled={submitting || isInsufficientStock}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isAdjustmentOut ? '#7C3AED' : '#10B981',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                opacity: submitting || isInsufficientStock ? 0.6 : 1,
              }}
            >
              {submitting ? (isBengali ? 'প্রসেসিং...' : 'Processing...') : (isBengali ? 'সমন্বয় নিশ্চিত করুন' : 'Confirm Adjustment')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
