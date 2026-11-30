import React, { useState, useRef, useEffect } from 'react';
import type { ProductPublic } from '../types/inventory.types';

interface BarcodeLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductPublic[];
  onSelectProduct: (product: ProductPublic) => void;
  isBengali: boolean;
}

export const BarcodeLookupModal: React.FC<BarcodeLookupModalProps> = ({
  isOpen,
  onClose,
  products,
  onSelectProduct,
  isBengali,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [foundProduct, setFoundProduct] = useState<ProductPublic | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setFoundProduct(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    const clean = term.trim().toUpperCase();
    if (!clean) {
      setFoundProduct(null);
      return;
    }

    const match = products.find(
      (p) =>
        (p.barcode && p.barcode.trim() === term.trim()) ||
        p.sku.toUpperCase() === clean ||
        p.name.toUpperCase().includes(clean)
    );

    setFoundProduct(match || null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (foundProduct) {
        onSelectProduct(foundProduct);
        onClose();
      }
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
          maxWidth: '480px',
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
              {isBengali ? 'বারকোড বা এসকেইউ স্ক্যান' : 'Barcode & SKU Scanner'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>
              {isBengali ? 'ইউএসবি স্ক্যানার দিয়ে স্ক্যান করুন বা ম্যানুয়ালি লিখুন' : 'Use USB barcode scanner or type manually'}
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

        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ position: 'relative' }}>
              <input
                ref={inputRef}
                type="text"
                placeholder={isBengali ? 'বারকোড বা SKU কোড স্ক্যান করুন...' : 'Scan barcode or enter SKU...'}
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 42px',
                  borderRadius: '10px',
                  border: '2px solid #16C2FF',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
              <span style={{ position: 'absolute', left: '14px', top: '13px', fontSize: '1.1rem' }}>
                🔍
              </span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px', display: 'block' }}>
              {isBengali
                ? '💡 যেকোনো USB হ্যান্ডহেল্ড বারকোড রিডার স্বয়ংক্রিয়ভাবে ইনপুট গ্রহণ করে।'
                : '💡 Handheld USB barcode scanners will automatically enter data and submit.'}
            </span>
          </div>

          {foundProduct ? (
            <div
              style={{
                backgroundColor: 'rgba(22, 194, 255, 0.08)',
                border: '1px solid #16C2FF',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A', fontWeight: 700 }}>
                    {foundProduct.name}
                  </h4>
                  {foundProduct.nameBn && (
                    <div style={{ fontSize: '0.85rem', color: '#64748B' }}>{foundProduct.nameBn}</div>
                  )}
                </div>
                <span
                  style={{
                    backgroundColor: '#E0F2FE',
                    color: '#0284C7',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  {foundProduct.sku}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px', fontSize: '0.85rem' }}>
                <div>
                  <span style={{ color: '#64748B' }}>{isBengali ? 'মজুদ স্টক:' : 'Current Stock:'} </span>
                  <strong style={{ color: (foundProduct.currentStockQuantity ?? 0) <= 0 ? '#DC2626' : '#0F172A' }}>
                    {foundProduct.currentStockQuantity ?? 0} {foundProduct.unit}
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#64748B' }}>{isBengali ? 'বিক্রয়মূল্য:' : 'Selling Price:'} </span>
                  <strong>৳{(foundProduct.sellingPriceMinor / 100).toFixed(2)}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748B' }}>{isBengali ? 'ক্রয়মূল্য:' : 'Cost Price:'} </span>
                  <strong>৳{(foundProduct.purchasePriceMinor / 100).toFixed(2)}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748B' }}>{isBengali ? 'বারকোড:' : 'Barcode:'} </span>
                  <strong style={{ fontFamily: 'monospace' }}>{foundProduct.barcode || 'N/A'}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectProduct(foundProduct);
                  onClose();
                }}
                style={{
                  marginTop: '10px',
                  padding: '10px 16px',
                  backgroundColor: '#16C2FF',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                {isBengali ? 'এই পণ্যের বিস্তারিত দেখুন / সমন্বয় করুন' : 'Select Product / Adjust Stock'}
              </button>
            </div>
          ) : searchTerm.trim() ? (
            <div style={{ textAlign: 'center', padding: '24px 16px', color: '#94A3B8' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                {isBengali ? `'${searchTerm}' দিয়ে কোনো পণ্য পাওয়া যায়নি` : `No product found for '${searchTerm}'`}
              </p>
            </div>
          ) : null}
        </div>

        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'flex-end',
            backgroundColor: '#F8FAFC',
            borderRadius: '0 0 16px 16px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#475569',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
