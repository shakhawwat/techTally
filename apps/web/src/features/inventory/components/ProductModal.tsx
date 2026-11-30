import React, { useState, useEffect } from 'react';
import type {
  ProductPublic,
  ProductCategoryPublic,
  CreateProductInput,
  UpdateProductInput
} from '../types/inventory.types';
import { ProductType, UnitOfMeasurement } from '../types/inventory.types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitCreate: (input: CreateProductInput) => Promise<any>;
  onSubmitUpdate: (productId: string, input: UpdateProductInput) => Promise<any>;
  productToEdit?: ProductPublic | null;
  categories: ProductCategoryPublic[];
  isBengali: boolean;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSubmitCreate,
  onSubmitUpdate,
  productToEdit,
  categories,
  isBengali,
}) => {
  const isEditing = Boolean(productToEdit);

  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [productType, setProductType] = useState<ProductType>(ProductType.PHYSICAL);
  const [unit, setUnit] = useState<string>(UnitOfMeasurement.PIECE);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [trackInventory, setTrackInventory] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name);
      setNameBn(productToEdit.nameBn || '');
      setDescription(productToEdit.description || '');
      setSku(productToEdit.sku);
      setBarcode(productToEdit.barcode || '');
      setCategoryId(productToEdit.categoryId || '');
      setProductType(productToEdit.productType);
      setUnit(productToEdit.unit);
      setPurchasePrice((productToEdit.purchasePriceMinor / 100).toFixed(2));
      setSellingPrice((productToEdit.sellingPriceMinor / 100).toFixed(2));
      setLowStockThreshold(productToEdit.lowStockThreshold.toString());
      setTrackInventory(productToEdit.trackInventory);
    } else {
      setName('');
      setNameBn('');
      setDescription('');
      setSku('');
      setBarcode('');
      setCategoryId('');
      setProductType(ProductType.PHYSICAL);
      setUnit(UnitOfMeasurement.PIECE);
      setPurchasePrice('');
      setSellingPrice('');
      setLowStockThreshold('5');
      setTrackInventory(true);
    }
    setError(null);
  }, [productToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError(isBengali ? 'পণ্যের নাম লিখুন।' : 'Product name is required.');
      return;
    }
    if (!sku.trim()) {
      setError(isBengali ? 'পণ্যের এসকেইউ (SKU) কোড লিখুন।' : 'SKU is required.');
      return;
    }

    const buyPriceNum = parseFloat(purchasePrice || '0');
    const sellPriceNum = parseFloat(sellingPrice || '0');
    const thresholdNum = parseFloat(lowStockThreshold || '0');

    if (isNaN(buyPriceNum) || buyPriceNum < 0) {
      setError(isBengali ? 'সঠিক ক্রয়মূল্য লিখুন।' : 'Enter a valid purchase price.');
      return;
    }
    if (isNaN(sellPriceNum) || sellPriceNum < 0) {
      setError(isBengali ? 'সঠিক বিক্রয়মূল্য লিখুন।' : 'Enter a valid selling price.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && productToEdit) {
        await onSubmitUpdate(productToEdit.id, {
          name: name.trim(),
          nameBn: nameBn.trim() || undefined,
          description: description.trim() || undefined,
          sku: sku.trim().toUpperCase(),
          barcode: barcode.trim() || null,
          categoryId: categoryId || null,
          unit,
          purchasePriceMinor: Math.round(buyPriceNum * 100),
          sellingPriceMinor: Math.round(sellPriceNum * 100),
          lowStockThreshold: thresholdNum,
          trackInventory
        });
      } else {
        await onSubmitCreate({
          name: name.trim(),
          nameBn: nameBn.trim() || undefined,
          description: description.trim() || undefined,
          sku: sku.trim().toUpperCase(),
          barcode: barcode.trim() || undefined,
          categoryId: categoryId || undefined,
          productType,
          unit,
          purchasePriceMinor: Math.round(buyPriceNum * 100),
          sellingPriceMinor: Math.round(sellPriceNum * 100),
          lowStockThreshold: thresholdNum,
          trackInventory
        });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Operation failed');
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
          maxWidth: '560px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        {/* Header */}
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
              {isEditing
                ? isBengali
                  ? 'পণ্য সম্পাদনা করুন'
                  : 'Edit Product'
                : isBengali
                ? 'নতুন পণ্য যোগ করুন'
                : 'Add New Product'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>
              {isBengali ? 'পণ্যের নাম, দাম ও স্টক ট্র্যাকিং তথ্য দিন' : 'Enter product details, pricing, and stock settings'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.25rem',
              color: '#94A3B8',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'পণ্যের নাম (ইংরেজি/মূল)*' : 'Product Name*'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isBengali ? 'যেমন: Miniket Rice' : 'e.g. Miniket Rice'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'বাংলা নাম (ঐচ্ছিক)' : 'Bengali Name (Optional)'}
                </label>
                <input
                  type="text"
                  placeholder={isBengali ? 'যেমন: মিনিকেট চাল' : 'e.g. মিনিকেট চাল'}
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'এসকেইউ কোড (SKU)*' : 'SKU Code*'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RICE-001"
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                    textTransform: 'uppercase',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'বারকোড (ঐচ্ছিক)' : 'Barcode (Optional)'}
                </label>
                <input
                  type="text"
                  placeholder="e.g. 8941234567890"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'ক্যাটাগরি' : 'Category'}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                    boxSizing: 'border-box',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <option value="">{isBengali ? '-- ক্যাটাগরি নির্বাচন করুন --' : '-- Select Category --'}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'পরিমাপের একক*' : 'Unit of Measurement*'}
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                    boxSizing: 'border-box',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <option value={UnitOfMeasurement.PIECE}>{isBengali ? 'পিস (Piece / টি)' : 'Piece (PIECE)'}</option>
                  <option value={UnitOfMeasurement.KILOGRAM}>{isBengali ? 'কেজি (Kilogram)' : 'Kilogram (KG)'}</option>
                  <option value={UnitOfMeasurement.GRAM}>{isBengali ? 'গ্রাম (Gram)' : 'Gram (G)'}</option>
                  <option value={UnitOfMeasurement.LITER}>{isBengali ? 'লিটার (Liter)' : 'Liter (L)'}</option>
                  <option value={UnitOfMeasurement.MILLILITER}>{isBengali ? 'মিলি (Milliliter)' : 'Milliliter (ML)'}</option>
                  <option value={UnitOfMeasurement.BOX}>{isBengali ? 'বক্স (Box)' : 'Box'}</option>
                  <option value={UnitOfMeasurement.PACKET}>{isBengali ? 'প্যাকেট (Packet)' : 'Packet'}</option>
                  <option value={UnitOfMeasurement.METER}>{isBengali ? 'মিটার (Meter)' : 'Meter'}</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'ক্রয়মূল্য (৳)' : 'Purchase Price (BDT)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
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

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'বিক্রয়মূল্য (৳)' : 'Selling Price (BDT)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  {isBengali ? 'কম স্টক অ্যালার্ট লিমিট' : 'Low Stock Alert Limit'}
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="5"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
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

              <div style={{ display: 'flex', alignItems: 'center', marginTop: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                  <input
                    type="checkbox"
                    checked={trackInventory}
                    onChange={(e) => setTrackInventory(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#16C2FF' }}
                  />
                  <span>{isBengali ? 'ইনভেন্টরি স্টক ট্র্যাক করুন' : 'Track Inventory Stock'}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              padding: '16px 24px',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              backgroundColor: '#F8FAFC',
              borderRadius: '0 0 16px 16px',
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
                backgroundColor: '#16C2FF',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting
                ? isBengali
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : isEditing
                ? isBengali
                  ? 'হালনাগাদ করুন'
                  : 'Update'
                : isBengali
                ? 'পণ্য তৈরি করুন'
                : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
