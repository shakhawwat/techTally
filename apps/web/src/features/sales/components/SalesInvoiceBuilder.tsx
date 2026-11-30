import React, { useState, useEffect } from 'react';
import {
  SalePaymentType,
  SalesInvoicePublic,
  CreateSalesInvoiceInput,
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
  availableStock?: number;
}

interface SalesInvoiceBuilderProps {
  businessId: string;
  isBengali?: boolean;
  onClose: () => void;
  onSuccess: (invoice: SalesInvoicePublic) => void;
}

export const SalesInvoiceBuilder: React.FC<SalesInvoiceBuilderProps> = ({
  businessId,
  isBengali = true,
  onClose,
  onSuccess,
}) => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [paymentType, setPaymentType] = useState<SalePaymentType>(SalePaymentType.CASH);
  const [invoiceDate, setInvoiceDate] = useState<string>(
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
    // Load customers from Khata contacts
    khataService
      .listContacts(businessId, { type: 'CUSTOMER' })
      .then((res) => {
        if (res.success && res.data) {
          setCustomers(res.data);
        }
      })
      .catch(() => {});

    // Load products from inventory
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
        unitPriceStr: (selectedProd.sellingPriceMinor / 100).toFixed(2),
        lineDiscountStr: updated[index].lineDiscountStr,
        availableStock: selectedProd.currentStockQuantity ?? 0,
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

    if (paymentType === SalePaymentType.CREDIT && !selectedCustomerId) {
      setError(
        isBengali
          ? 'বাকিতে বিক্রির ক্ষেত্রে কাস্টমার নির্বাচন করা বাধ্যতামূলক'
          : 'Customer must be selected for Credit Sale'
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
            ? `আইটেম ${i + 1} এর একক মূল্য সঠিক নয়`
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

    const payload: CreateSalesInvoiceInput = {
      customerPublicId: selectedCustomerId || undefined,
      invoiceDate: new Date(invoiceDate).toISOString(),
      dueDate: new Date(dueDate).toISOString(),
      paymentType,
      lineItems: formattedItems,
      discountMinor: overallDiscountMinor > 0 ? overallDiscountMinor : undefined,
      description: description.trim() || undefined,
      issueImmediately,
    };

    setLoading(true);
    try {
      const res = await invoiceApiService.createSalesInvoice(businessId, payload);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || (isBengali ? 'চালান তৈরি ব্যর্থ হয়েছে' : 'Failed to create invoice'));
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
              {isBengali ? 'নতুন বিক্রয় চালান তৈরি' : 'Create Sales Invoice'}
            </h2>
            <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '2px' }}>
              {isBengali ? 'পণ্য বিক্রয়, রসিদ প্রিন্ট ও খাতা সমন্বয়' : 'Record sale with inventory & double-entry ledger'}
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
                {isBengali ? 'কাস্টমার / গ্রাহক' : 'Customer'}
                {paymentType === SalePaymentType.CREDIT && <span style={{ color: '#DC2626' }}> *</span>}
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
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
                <option value="">{isBengali ? '-- সাধারণ গ্রাহক (ক্যাশ) --' : '-- Walk-in Cash Customer --'}</option>
                {customers.map((c) => (
                  <option key={c.id || c.publicId} value={c.publicId || c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'পেমেন্ট ধরন*' : 'Payment Type*'}
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as SalePaymentType)}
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
                <option value={SalePaymentType.CASH}>{isBengali ? '💵 নগদ ক্যাশ' : '💵 Cash Sale'}</option>
                <option value={SalePaymentType.CREDIT}>{isBengali ? '📒 বাকি (ক্রেডিট)' : '📒 Credit Sale'}</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'চালান তারিখ*' : 'Invoice Date*'}
              </label>
              <input
                type="date"
                required
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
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
                {isBengali ? 'পণ্যের আইটেম তালিকা*' : 'Invoice Line Items*'}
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
              {lineItems.map((item, idx) => {
                const isOutOfStock =
                  item.availableStock !== undefined && item.availableStock < item.quantity;

                return (
                  <div
                    key={idx}
                    style={{
                      padding: '12px',
                      backgroundColor: '#F8FAFC',
                      border: `1px solid ${isOutOfStock ? '#FECACA' : '#E2E8F0'}`,
                      borderRadius: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 40px', gap: '10px', alignItems: 'center' }}>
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
                          <option value="">{isBengali ? '-- ইনভেন্টরি থেকে নির্বাচন করুন --' : '-- Choose Inventory Product --'}</option>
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

                      {/* Unit Price */}
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '2px' }}>
                          {isBengali ? 'একক মূল্য (৳)' : 'Unit Price (BDT)'}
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

                    {isOutOfStock && (
                      <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600 }}>
                        ⚠️ {isBengali ? `স্টক অপর্যাপ্ত! বর্তমান মজুদ: ${item.availableStock} ${item.unit}` : `Insufficient stock! Current stock: ${item.availableStock}`}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Discount & Totals Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'flex-start' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                {isBengali ? 'সার্বিক বিশেষ ছাড় (টাকা)' : 'Overall Discount (BDT)'}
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
                {isBengali ? 'বিবরণ / নোট' : 'Invoice Notes / Memo'}
              </label>
              <input
                type="text"
                placeholder={isBengali ? 'চালান সম্পর্কিত অতিরিক্ত মন্তব্য' : 'Remarks / customer reference'}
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
                <span>{isBengali ? 'মোট চালান মূল্য' : 'Grand Total'}:</span>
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
              backgroundColor: '#16C2FF',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (isBengali ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (isBengali ? 'চালান ইস্যু করুন' : 'Issue Invoice')}
          </button>
        </div>
      </div>
    </div>
  );
};
