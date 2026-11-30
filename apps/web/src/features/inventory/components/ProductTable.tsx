import React from 'react';
import type { ProductPublic, ProductCategoryPublic } from '../types/inventory.types';

interface ProductTableProps {
  products: ProductPublic[];
  categories: ProductCategoryPublic[];
  loading: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  categoryIdFilter: string;
  onCategoryFilterChange: (catId: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  page: number;
  totalProducts: number;
  limit: number;
  onPageChange: (newPage: number) => void;
  onEditProduct: (product: ProductPublic) => void;
  onAdjustProduct: (product: ProductPublic) => void;
  onViewMovements: (productId: string) => void;
  onArchiveProduct: (product: ProductPublic) => void;
  isBengali: boolean;
}

export const ProductTable: React.FC<ProductTableProps> = ({
  products,
  categories,
  loading,
  search,
  onSearchChange,
  categoryIdFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  page,
  totalProducts,
  limit,
  onPageChange,
  onEditProduct,
  onAdjustProduct,
  onViewMovements,
  onArchiveProduct,
  isBengali,
}) => {
  const totalPages = Math.ceil(totalProducts / limit) || 1;

  const getStockBadge = (product: ProductPublic) => {
    const qty = product.currentStockQuantity ?? 0;
    const threshold = product.lowStockThreshold;

    if (!product.trackInventory) {
      return {
        text: isBengali ? 'ট্র্যাকহীন' : 'Untracked',
        bg: '#F1F5F9',
        color: '#64748B',
      };
    }

    if (qty <= 0) {
      return {
        text: isBengali ? 'স্টক শেষ' : 'Out of Stock',
        bg: '#FEE2E2',
        color: '#DC2626',
      };
    }
    if (qty <= threshold) {
      return {
        text: isBengali ? `কম স্টক (${qty})` : `Low Stock (${qty})`,
        bg: '#FEF3C7',
        color: '#D97706',
      };
    }
    return {
      text: `${qty} ${product.unit}`,
      bg: '#DCFCE7',
      color: '#059669',
    };
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        marginTop: '16px',
      }}
    >
      {/* Table Toolbar */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FAFCFE',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', flex: 1 }}>
          {/* Search Bar */}
          <div style={{ position: 'relative', minWidth: '240px', flex: '1 1 240px' }}>
            <input
              type="text"
              placeholder={isBengali ? 'পণ্য, SKU বা বারকোড খুঁজুন...' : 'Search by name, SKU or barcode...'}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.85rem',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            <span style={{ position: 'absolute', left: '10px', top: '8px', color: '#94A3B8', fontSize: '0.9rem' }}>
              🔍
            </span>
          </div>

          {/* Category Filter */}
          <select
            value={categoryIdFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              backgroundColor: '#FFFFFF',
              color: '#334155',
            }}
          >
            <option value="">{isBengali ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.85rem',
              backgroundColor: '#FFFFFF',
              color: '#334155',
            }}
          >
            <option value="">{isBengali ? 'সক্রিয় পণ্যসমূহ' : 'Active Products'}</option>
            <option value="ACTIVE">{isBengali ? 'শুধুমাত্র সক্রিয়' : 'Active Only'}</option>
            <option value="ARCHIVED">{isBengali ? 'আর্কাইভকৃত' : 'Archived'}</option>
          </select>
        </div>

        <div style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: 600 }}>
          {isBengali ? `মোট পণ্য: ${totalProducts}` : `Total Products: ${totalProducts}`}
        </div>
      </div>

      {/* Table Body */}
      {loading ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748B' }}>
          <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>⏳</div>
          <div>{isBengali ? 'পণ্য তালিকা লোড হচ্ছে...' : 'Loading inventory products...'}</div>
        </div>
      ) : products.length === 0 ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', color: '#94A3B8' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📦</div>
          <h4 style={{ margin: '0 0 6px 0', color: '#0F172A', fontWeight: 700 }}>
            {isBengali ? 'কোনো পণ্য পাওয়া যায়নি' : 'No Products Found'}
          </h4>
          <p style={{ margin: 0, fontSize: '0.85rem' }}>
            {search.trim()
              ? isBengali
                ? `'${search}' এর সাথে মিলে এমন কোনো পণ্য নেই। ফিল্টার পরিবর্তন করুন।`
                : `No products match '${search}'. Try adjusting search filters.`
              : isBengali
              ? 'আপনার ব্যবসার প্রথম পণ্য যোগ করতে উপরের বাটনে ক্লিক করুন।'
              : 'Click Add Product above to add your first inventory item.'}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E2E8F0', textAlign: 'left', backgroundColor: '#F8FAFC', color: '#475569' }}>
                <th style={{ padding: '12px 16px' }}>{isBengali ? 'পণ্যের নাম' : 'Product Name'}</th>
                <th style={{ padding: '12px 12px' }}>{isBengali ? 'SKU / কোড' : 'SKU / Code'}</th>
                <th style={{ padding: '12px 12px' }}>{isBengali ? 'ক্যাটাগরি' : 'Category'}</th>
                <th style={{ padding: '12px 12px', textAlign: 'center' }}>{isBengali ? 'বর্তমান মজুদ' : 'Stock Level'}</th>
                <th style={{ padding: '12px 12px', textAlign: 'right' }}>{isBengali ? 'ক্রয় / বিক্রয় মূল্য' : 'Buy / Sell Price'}</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>{isBengali ? 'স্টক মূল্য' : 'Stock Value'}</th>
                <th style={{ padding: '12px 16px', textAlign: 'center' }}>{isBengali ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const badge = getStockBadge(p);
                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: '1px solid #F1F5F9',
                      transition: 'background-color 0.1s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>{p.name}</div>
                      {p.nameBn && (
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{p.nameBn}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px 12px' }}>
                      <span
                        style={{
                          backgroundColor: '#F1F5F9',
                          color: '#334155',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                        }}
                      >
                        {p.sku}
                      </span>
                      {p.barcode && (
                        <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '2px', fontFamily: 'monospace' }}>
                          {p.barcode}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px 12px', color: '#475569' }}>
                      {p.categoryName || '—'}
                    </td>
                    <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: badge.bg,
                          color: badge.color,
                        }}
                      >
                        {badge.text}
                      </span>
                    </td>
                    <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>
                        ৳{(p.sellingPriceMinor / 100).toFixed(2)}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                        ক্রয়: ৳{(p.purchasePriceMinor / 100).toFixed(2)}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>
                      ৳{((p.stockValuationMinor ?? 0) / 100).toFixed(2)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                        <button
                          type="button"
                          title={isBengali ? 'সমন্বয় করুন' : 'Adjust Stock'}
                          onClick={() => onAdjustProduct(p)}
                          style={{
                            padding: '5px 8px',
                            borderRadius: '6px',
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#FFFFFF',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          ⚖️
                        </button>
                        <button
                          type="button"
                          title={isBengali ? 'সম্পাদনা করুন' : 'Edit Product'}
                          onClick={() => onEditProduct(p)}
                          style={{
                            padding: '5px 8px',
                            borderRadius: '6px',
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#FFFFFF',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          title={isBengali ? 'মুভমেন্ট ইতিহাস' : 'Movement Ledger'}
                          onClick={() => onViewMovements(p.id)}
                          style={{
                            padding: '5px 8px',
                            borderRadius: '6px',
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#FFFFFF',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          📜
                        </button>
                        <button
                          type="button"
                          title={isBengali ? 'আর্কাইভ করুন' : 'Archive Product'}
                          onClick={() => onArchiveProduct(p)}
                          style={{
                            padding: '5px 8px',
                            borderRadius: '6px',
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#FFFFFF',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            color: '#94A3B8',
                          }}
                        >
                          📦
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <div
        style={{
          padding: '12px 20px',
          borderTop: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FAFCFE',
          fontSize: '0.8rem',
          color: '#64748B',
        }}
      >
        <div>
          {isBengali ? `পৃষ্ঠা ${page} এর ${totalPages}` : `Page ${page} of ${totalPages}`}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: page <= 1 ? '#CBD5E1' : '#334155',
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
              fontWeight: 600,
            }}
          >
            {isBengali ? 'পূর্ববর্তী' : 'Previous'}
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: page >= totalPages ? '#CBD5E1' : '#334155',
              cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              fontWeight: 600,
            }}
          >
            {isBengali ? 'পরবর্তী' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
};
