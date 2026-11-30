import React, { useState, useEffect } from 'react';
import {
  PurchasePaymentType,
  PurchaseInvoicePublic,
  CreatePurchaseInvoiceInput,
} from '../../invoices/types/invoice.types';
import { invoiceApiService } from '../../invoices/services/invoiceApiService';
import { inventoryService } from '../../inventory/services/inventoryService';
import { khataService } from '../../khata/services/khataService';
import { formatPoisha, parseToPoisha } from '../../khata/utils/money';

interface LineItemDraft {
  productPublicId?: string;
  productName: string;
  sku?: string;
  quantity: number;
  unit: string;
  unitPriceStr: string;
  lineDiscountStr: string;
}

interface PurchaseInvoiceBuilderProps {
  businessId: string;
  isBengali?: boolean;
  onClose: () => void;
  onSuccess: (invoice: PurchaseInvoicePublic) => void;
}

export const PurchaseInvoiceBuilder: React.FC<PurchaseInvoiceBuilderProps> = ({
  businessId,
  isBengali = true,
  onClose,
  onSuccess,
}) => {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [supplierInvoiceReference, setSupplierInvoiceReference] = useState<string>('');
  const [paymentType, setPaymentType] = useState<PurchasePaymentType>(PurchasePaymentType.CASH);
  const [purchaseDate, setPurchaseDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [overallDiscountStr, setOverallDiscountStr] = useState<string>('');
  const [description, setDescription] = useState<string>('');

  const [lineItems, setLineItems] = useState<LineItemDraft[]>([
    {
      productName: '',
      quantity: 1,
      unit: 'PIECE',
      unitPriceStr: '',
      lineDiscountStr: '',
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    khataService
      .listContacts(businessId, { type: 'SUPPLIER' })
      .then((res) => {
        if (res.success && res.data) {
          setSuppliers(res.data);
        }
      })
      .catch(() => {});

    inventoryService
      .listProducts(businessId, { limit: 100 })
      .then((res) => {
        if (res.success && res.data?.products) {
          setProducts(res.data.products);
        }
      })
      .catch(() => {});
  }, [businessId]);

  const handleProductSelect = (index: number, productId: string) => {
    const selectedProd = products.find((p) => p.id === productId);
    const updated = [...lineItems];
    if (selectedProd) {
      updated[index] = {
        productPublicId: selectedProd.id,
        productName: selectedProd.name,
        sku: selectedProd.sku || '',
        quantity: updated[index].quantity > 0 ? updated[index].quantity : 1,
        unit: selectedProd.unit || 'PIECE',
        unitPriceStr: (selectedProd.purchasePriceMinor / 100).toFixed(2),
        lineDiscountStr: updated[index].lineDiscountStr,
      };
    } else {
      updated[index].productPublicId = undefined;
    }
    setLineItems(updated);
  };

  const handleLineChange = (index: number, field: keyof LineItemDraft, value: any) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    setLineItems(updated);
  };

  const addLineItem = () => {
    setLineItems([
      ...lineItems,
      {
        productName: '',
        quantity: 1,
        unit: 'PIECE',
        unitPriceStr: '',
        lineDiscountStr: '',
      },
    ]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  // Compute live totals
  let subtotalMinor = 0;
  for (const item of lineItems) {
    let unitPriceMinor = 0;
    try {
      if (item.unitPriceStr.trim()) {
        unitPriceMinor = parseToPoisha(item.unitPriceStr);
      }
    } catch {}
    subtotalMinor += unitPriceMinor * item.quantity;
  }

  let overallDiscountMinor = 0;
  try {
    if (overallDiscountStr.trim()) {
      overallDiscountMinor = parseToPoisha(overallDiscountStr);
    }
  } catch {}

  const grandTotalMinor = Math.max(0, subtotalMinor - overallDiscountMinor);

  const handleSubmit = async (issueImmediately: boolean) => {
    setError(null);

    if (paymentType === PurchasePaymentType.CREDIT && !selectedSupplierId) {
      setError(
        isBengali
          ? 'বাকিতে ক্রয়ের ক্ষেত্রে সরবরাহকারী নির্বাচন করা বাধ্যতামূলক'
          : 'Supplier must be selected for Credit Purchase'
      );
      return;
    }

    if (lineItems.length === 0) {
      setError(isBengali ? 'অন্তত একটি আইটেম যোগ করুন' : 'Add at least one line item');
      return;
    }

    const formattedItems = [];
    for (let i = 0; i < lineItems.length; i++) {
      const item = lineItems[i];
      if (!item.productName.trim()) {
        setError(
          isBengali
            ? `আইটেম ${i + 1} এর পণ্যের নাম প্রদান করুন`
            : `Product name required for item ${i + 1}`
        );
        return;
      }
      if (item.quantity <= 0) {
        setError(
          isBengali
            ? `আইটেম ${i + 1} এর পরিমাণ অবশ্যই ০ এর বেশি হতে হবে`
            : `Quantity must be greater than zero for item ${i + 1}`
        );
        return;
      }

      let unitPriceMinor = 0;
      try {
        unitPriceMinor = parseToPoisha(item.unitPriceStr);
      } catch (e: any) {
        setError(
          isBengali
            ? `আইটেম ${i + 1} এর ক্রয় মূল্য সঠিক নয়`
            : `Invalid unit price for item ${i + 1}`
        );
        return;
      }

      let lineDiscountMinor = 0;
      if (item.lineDiscountStr.trim()) {
        try {
          lineDiscountMinor = parseToPoisha(item.lineDiscountStr);
        } catch {}
      }

      formattedItems.push({
        productPublicId: item.productPublicId || undefined,
        productName: item.productName.trim(),
        sku: item.sku || undefined,
        quantity: item.quantity,
        unit: item.unit || 'PIECE',
        unitPriceMinor,
        lineDiscountMinor,
      });
    }

    const payload: CreatePurchaseInvoiceInput = {
      supplierPublicId: selectedSupplierId || undefined,
      supplierInvoiceReference: supplierInvoiceReference.trim() || undefined,
      purchaseDate: new Date(purchaseDate).toISOString(),
      dueDate: new Date(dueDate).toISOString(),
      paymentType,
      lineItems: formattedItems,
      discountMinor: overallDiscountMinor > 0 ? overallDiscountMinor : undefined,
      description: description.trim() || undefined,
      issueImmediately,
    };

    setLoading(true);
    try {
      const res = await invoiceApiService.createPurchaseInvoice(businessId, payload);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || (isBengali ? 'বিল তৈরি ব্যর্থ হয়েছে' : 'Failed to create bill'));
      }
      onSuccess(res.data);
      onClose();
    } catch (err: any) {
      setError(err.message || (isBengali ? 'ত্রুটি ঘটেছে' : 'An error occurred'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '920px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0F172A' }}>
              {isBengali ? 'নতুন ক্রয় বিল এন্ট্রি' : 'Create Purchase Bill'}
            </h2>
            <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '2px' }}>
              {isBengali ? 'পণ্য প্রাপ্তি, স্টক বৃদ্ধি ও সরবরাহকারী দেনা হিসাব' : 'Inventory receipt with WAC cost accounting'}
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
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
        <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && (
            <div
              style={{
                backgroundColor: '#FEE2E2',
                color: '#DC2626',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '0.85rem',
              }}
            >
              {error}
            </div>
          )}

          {/* Top Form Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'সরবরাহকারী (সাপ্লায়ার)' : 'Supplier'}
                {paymentType === PurchasePaymentType.CREDIT && <span style={{ color: '#DC2626' }}> *</span>}
              </label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  backgroundColor: 'white',
                  boxSizing: 'border-box',
                }}
              >
                <option value="">{isBengali ? '-- সাধারণ সরবরাহকারী --' : '-- Standard Supplier --'}</option>
                {suppliers.map((s) => (
                  <option key={s.id || s.publicId} value={s.publicId || s.id}>
                    {s.name} {s.phone ? `(${s.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'চালান নম্বর / রেফারেন্স' : 'Supplier Invoice Ref'}
              </label>
              <input
                type="text"
                placeholder={isBengali ? 'উদা: SUP-8891' : 'e.g. SUP-8891'}
                value={supplierInvoiceReference}
                onChange={(e) => setSupplierInvoiceReference(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'পেমেন্ট ধরন*' : 'Payment Type*'}
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as PurchasePaymentType)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  backgroundColor: 'white',
                  boxSizing: 'border-box',
                }}
              >
                <option value={PurchasePaymentType.CASH}>{isBengali ? '💵 নগদ ক্যাশ' : '💵 Cash Purchase'}</option>
                <option value={PurchasePaymentType.CREDIT}>{isBengali ? '📒 বাকি (ক্রেডিট)' : '📒 Credit Purchase'}</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'ক্রয় তারিখ*' : 'Purchase Date*'}
              </label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'পরিশোধের শেষ তারিখ*' : 'Due Date*'}
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Line Items Builder */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0F172A' }}>
                {isBengali ? 'ক্রয়কৃত পণ্যের তালিকা*' : 'Purchased Items*'}:
              </div>
              <button
                type="button"
                onClick={addLineItem}
                style={{
                  padding: '6px 12px',
                  backgroundColor: '#EFF6FF',
                  color: '#2563EB',
                  border: '1px solid #BFDBFE',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + {isBengali ? 'নতুন আইটেম যোগ করুন' : 'Add Item'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {lineItems.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px',
                    backgroundColor: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr 1fr 1fr 40px',
                    gap: '10px',
                    alignItems: 'center',
                  }}
                >
                  {/* Product select or custom name */}
                  <div>
                    <select
                      value={item.productPublicId || ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          handleProductSelect(idx, e.target.value);
                        } else {
                          handleLineChange(idx, 'productPublicId', undefined);
                        }
                      }}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        backgroundColor: 'white',
                        marginBottom: '4px',
                        boxSizing: 'border-box',
                      }}
                    >
                      <option value="">{isBengali ? '-- ইনভেন্টরি থেকে পণ্য বাছুন --' : '-- Choose Inventory Product --'}</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (মজুদ: {p.currentStockQuantity ?? 0} {p.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder={isBengali ? 'পণ্যের নাম লিখুন' : 'Or type product name'}
                      value={item.productName}
                      onChange={(e) => handleLineChange(idx, 'productName', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Quantity */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '2px' }}>
                      {isBengali ? 'পরিমাণ' : 'Quantity'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={item.quantity}
                      onChange={(e) => handleLineChange(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Unit Purchase Price */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '2px' }}>
                      {isBengali ? 'ক্রয় মূল্য (৳)' : 'Purchase Price'}
                    </label>
                    <input
                      type="text"
                      placeholder="0.00"
                      value={item.unitPriceStr}
                      onChange={(e) => handleLineChange(idx, 'unitPriceStr', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Line Total Display */}
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{isBengali ? 'মোট' : 'Total'}</div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A', marginTop: '2px' }}>
                      {(() => {
                        let price = 0;
                        try {
                          price = parseToPoisha(item.unitPriceStr);
                        } catch {}
                        return formatPoisha(price * item.quantity, { isBengali });
                      })()}
                    </div>
                  </div>

                  {/* Remove item button */}
                  <div>
                    <button
                      type="button"
                      disabled={lineItems.length <= 1}
                      onClick={() => removeLineItem(idx)}
                      style={{
                        padding: '6px',
                        backgroundColor: '#FEE2E2',
                        color: '#DC2626',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: lineItems.length <= 1 ? 'not-allowed' : 'pointer',
                        opacity: lineItems.length <= 1 ? 0.4 : 1,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discount & Totals Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'flex-start' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'বিশেষ ছাড় (টাকা)' : 'Discount (BDT)'}
              </label>
              <input
                type="text"
                placeholder="0.00"
                value={overallDiscountStr}
                onChange={(e) => setOverallDiscountStr(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />

              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginTop: '12px', marginBottom: '6px' }}>
                {isBengali ? 'মন্তব্য / নোট' : 'Bill Remarks'}
              </label>
              <input
                type="text"
                placeholder={isBengali ? 'ক্রয় সংক্রান্ত অতিরিক্ত নোট' : 'Purchasing memo'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#475569' }}>
                <span>{isBengali ? 'সাবটোটাল' : 'Subtotal'}:</span>
                <span style={{ fontWeight: 600 }}>{formatPoisha(subtotalMinor, { isBengali })}</span>
              </div>
              {overallDiscountMinor > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#059669' }}>
                  <span>{isBengali ? 'ছাড়' : 'Discount'}:</span>
                  <span style={{ fontWeight: 600 }}>- {formatPoisha(overallDiscountMinor, { isBengali })}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  borderTop: '1px solid #CBD5E1',
                  paddingTop: '8px',
                  marginTop: '4px',
                }}
              >
                <span>{isBengali ? 'মোট ক্রয় মূল্য' : 'Total Bill'}:</span>
                <span>{formatPoisha(grandTotalMinor, { isBengali })}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            backgroundColor: '#F8FAFC',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            style={{
              padding: '10px 18px',
              backgroundColor: '#E2E8F0',
              color: '#334155',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'বাতিল' : 'Cancel'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit(false)}
            style={{
              padding: '10px 18px',
              backgroundColor: '#F1F5F9',
              color: '#334155',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? '...' : isBengali ? 'খসড়া সংরক্ষণ' : 'Save Draft'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit(true)}
            style={{
              padding: '10px 22px',
              backgroundColor: '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (isBengali ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (isBengali ? 'বিল ইস্যু করুন' : 'Issue Bill')}
          </button>
        </div>
      </div>
    </div>
  );
};
