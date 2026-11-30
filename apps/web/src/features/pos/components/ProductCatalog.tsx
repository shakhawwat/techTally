import React, { useState } from 'react';
import type { POSProductLookupItem } from '@techytally/contracts';

interface ProductCatalogProps {
  products: POSProductLookupItem[];
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: POSProductLookupItem) => void;
  isBengali: boolean;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  isLoading,
  searchQuery,
  onSearchChange,
  onSelectProduct,
  isBengali,
}) => {
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK'>('ALL');

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const filteredProducts = products.filter((p) => {
    if (stockFilter === 'IN_STOCK') {
      return p.productType === 'SERVICE' || p.availableStock > 0;
    }
    if (stockFilter === 'LOW_STOCK') {
      return p.isLowStock;
    }
    return true;
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #E2E8F0',
        overflow: 'hidden',
      }}
    >
      {/* Top Controls */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          backgroundColor: '#F8FAFC',
        }}
      >
        {/* Search Bar */}
        <div style={{ position: 'relative' }}>
          <span
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94A3B8',
              fontSize: '1rem',
            }}
          >
            🔍
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isBengali
                ? 'পণ্য খুঁজুন (নাম, SKU, বা বারকোড)...'
                : 'Search products by name, SKU or barcode...'
            }
            style={{
              width: '100%',
              padding: '10px 14px 10px 38px',
              borderRadius: '10px',
              border: '1px solid #CBD5E1',
              fontSize: '0.875rem',
              outline: 'none',
              boxSizing: 'border-box',
              backgroundColor: '#FFFFFF',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                cursor: 'pointer',
                fontSize: '0.875rem',
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setStockFilter('ALL')}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: stockFilter === 'ALL' ? '#16C2FF' : '#E2E8F0',
              backgroundColor: stockFilter === 'ALL' ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
              color: stockFilter === 'ALL' ? '#0284C7' : '#64748B',
            }}
          >
            {isBengali ? 'সব পণ্য' : 'All Products'}
          </button>
          <button
            type="button"
            onClick={() => setStockFilter('IN_STOCK')}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: stockFilter === 'IN_STOCK' ? '#10B981' : '#E2E8F0',
              backgroundColor: stockFilter === 'IN_STOCK' ? 'rgba(16, 185, 129, 0.12)' : '#FFFFFF',
              color: stockFilter === 'IN_STOCK' ? '#059669' : '#64748B',
            }}
          >
            {isBengali ? 'মজুদ আছে' : 'In Stock'}
          </button>
          <button
            type="button"
            onClick={() => setStockFilter('LOW_STOCK')}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: stockFilter === 'LOW_STOCK' ? '#F59E0B' : '#E2E8F0',
              backgroundColor: stockFilter === 'LOW_STOCK' ? 'rgba(245, 158, 11, 0.12)' : '#FFFFFF',
              color: stockFilter === 'LOW_STOCK' ? '#D97706' : '#64748B',
            }}
          >
            {isBengali ? 'কম মজুদ' : 'Low Stock'}
          </button>
        </div>
      </div>

      {/* Product Grid / List Container */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
        }}
      >
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>⏳</div>
            <div>{isBengali ? 'পণ্য লোড হচ্ছে...' : 'Loading products...'}</div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📦</div>
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>
              {isBengali ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}
            </div>
            <div style={{ fontSize: '0.8rem' }}>
              {isBengali
                ? 'অনুসন্ধান পরিবর্তন করুন বা ইনভেন্টরিতে নতুন পণ্য যোগ করুন'
                : 'Try different search keywords or add products in Inventory'}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            {filteredProducts.map((product) => {
              const isOutOfStock =
                product.productType === 'PHYSICAL' && product.availableStock <= 0;

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => onSelectProduct(product)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '12px',
                    textAlign: 'left',
                    cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                    opacity: isOutOfStock ? 0.55 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '120px',
                    transition: 'all 0.15s ease',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isOutOfStock) {
                      e.currentTarget.style.borderColor = '#16C2FF';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 12px rgba(22, 194, 255, 0.15)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isOutOfStock) {
                      e.currentTarget.style.borderColor = '#E2E8F0';
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)';
                    }
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.875rem',
                        color: '#0F172A',
                        lineHeight: 1.3,
                        marginBottom: '4px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {product.name}
                    </div>
                    {product.nameBn && product.nameBn !== product.name && (
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#64748B',
                          marginBottom: '4px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {product.nameBn}
                      </div>
                    )}
                    <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                      SKU: {product.sku}
                    </div>
                  </div>

                  <div style={{ marginTop: '10px' }}>
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: '1rem',
                        color: '#0284C7',
                        marginBottom: '4px',
                      }}
                    >
                      {formatMoney(product.sellingPriceMinor)}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '0.7rem',
                      }}
                    >
                      {product.productType === 'SERVICE' ? (
                        <span style={{ color: '#8B5CF6', fontWeight: 600 }}>
                          ⚙️ {isBengali ? 'সার্ভিস' : 'Service'}
                        </span>
                      ) : isOutOfStock ? (
                        <span style={{ color: '#EF4444', fontWeight: 700 }}>
                          ❌ {isBengali ? 'স্টক শেষ' : 'Out of Stock'}
                        </span>
                      ) : (
                        <span
                          style={{
                            color: product.isLowStock ? '#D97706' : '#059669',
                            fontWeight: 600,
                          }}
                        >
                          {product.availableStock} {product.unit}
                        </span>
                      )}
                      <span
                        style={{
                          backgroundColor: '#F1F5F9',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          color: '#475569',
                          fontWeight: 600,
                        }}
                      >
                        +
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
