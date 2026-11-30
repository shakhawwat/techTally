import React, { useState, useEffect } from 'react';
import type {
  POSCartLineInput,
  POSCartCalculationResult,
} from '@techytally/contracts';
import { khataService } from '../../khata/services/khataService';

export interface CartItemDraft extends POSCartLineInput {
  productPublicId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unit: string;
  unitPriceMinor: number;
  lineDiscountMinor: number;
  availableStock?: number;
  productType?: string;
}

interface CartPanelProps {
  businessId: string;
  cartItems: CartItemDraft[];
  orderDiscountMinor: number;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onUpdateLineDiscount: (productId: string, discountMinor: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onUpdateOrderDiscount: (discountMinor: number) => void;
  selectedCustomerId: string | null;
  onSelectCustomer: (customerId: string | null) => void;
  calculationResult: POSCartCalculationResult | null;
  onProceedToPay: () => void;
  isBengali: boolean;
}

export const CartPanel: React.FC<CartPanelProps> = ({
  businessId,
  cartItems,
  orderDiscountMinor,
  onUpdateQuantity,
  onUpdateLineDiscount,
  onRemoveItem,
  onClearCart,
  onUpdateOrderDiscount,
  selectedCustomerId,
  onSelectCustomer,
  calculationResult,
  onProceedToPay,
  isBengali,
}) => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [discountInput, setDiscountInput] = useState('');

  useEffect(() => {
    khataService
      .listContacts(businessId, { type: 'CUSTOMER' })
      .then((res) => {
        if (res.success && res.data) {
          setCustomers(res.data);
        }
      })
      .catch(() => {});
  }, [businessId]);

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.toLowerCase();
    return (
      c.displayName?.toLowerCase().includes(q) ||
      c.phone?.toLowerCase().includes(q)
    );
  });

  const subtotalMinor = calculationResult?.subtotalMinor ??
    cartItems.reduce((acc, it) => acc + it.quantity * it.unitPriceMinor, 0);

  const discountMinor = calculationResult?.discountMinor ??
    (cartItems.reduce((acc, it) => acc + (it.lineDiscountMinor || 0), 0) + orderDiscountMinor);

  const grandTotalMinor = calculationResult?.totalMinor ?? Math.max(0, subtotalMinor - discountMinor);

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
      {/* Header */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #E2E8F0',
          backgroundColor: '#F8FAFC',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.2rem' }}>🛒</span>
          <span style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
            {isBengali ? 'চেকআউট কার্ট' : 'Checkout Cart'}
          </span>
          <span
            style={{
              backgroundColor: '#16C2FF',
              color: '#FFFFFF',
              borderRadius: '20px',
              padding: '2px 8px',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            {cartItems.reduce((acc, it) => acc + it.quantity, 0)}
          </span>
        </div>

        {cartItems.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            style={{
              background: 'none',
              border: 'none',
              color: '#EF4444',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'কার্ট খালি করুন' : 'Clear Cart'}
          </button>
        )}
      </div>

      {/* Customer Selector Bar */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid #E2E8F0',
          backgroundColor: '#FFFFFF',
          position: 'relative',
        }}
      >
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', marginBottom: '6px' }}>
          {isBengali ? 'গ্রাহক নির্বাচন (Customer):' : 'Customer Selection:'}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => onSelectCustomer(null)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: !selectedCustomerId ? '#16C2FF' : '#E2E8F0',
              backgroundColor: !selectedCustomerId ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
              color: !selectedCustomerId ? '#0284C7' : '#64748B',
            }}
          >
            🚶 {isBengali ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in'}
          </button>

          <button
            type="button"
            onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
            style={{
              flex: 1,
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: selectedCustomerId ? '#16C2FF' : '#CBD5E1',
              backgroundColor: selectedCustomerId ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
              color: selectedCustomerId ? '#0284C7' : '#0F172A',
              textAlign: 'left',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {selectedCustomer ? (
              <span>
                👤 {selectedCustomer.displayName} ({selectedCustomer.phone || 'No phone'})
              </span>
            ) : (
              <span style={{ color: '#64748B' }}>
                🔍 {isBengali ? 'রেজিস্টার্ড গ্রাহক খুঁজুন...' : 'Search registered customer...'}
              </span>
            )}
          </button>
        </div>

        {/* Customer Dropdown */}
        {showCustomerDropdown && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: '16px',
              right: '16px',
              backgroundColor: '#FFFFFF',
              borderRadius: '10px',
              border: '1px solid #CBD5E1',
              boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
              zIndex: 100,
              maxHeight: '220px',
              overflowY: 'auto',
              padding: '8px',
            }}
          >
            <input
              type="text"
              autoFocus
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder={isBengali ? 'নাম বা মোবাইল নম্বর লিখুন...' : 'Filter name or phone...'}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                fontSize: '0.8rem',
                outline: 'none',
                boxSizing: 'border-box',
                marginBottom: '6px',
              }}
            />

            {filteredCustomers.length === 0 ? (
              <div style={{ padding: '8px', fontSize: '0.75rem', color: '#64748B', textAlign: 'center' }}>
                {isBengali ? 'কোনো গ্রাহক পাওয়া যায়নি' : 'No customers match'}
              </div>
            ) : (
              filteredCustomers.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    onSelectCustomer(c.id);
                    setShowCustomerDropdown(false);
                    setCustomerSearch('');
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: selectedCustomerId === c.id ? '#F0F9FF' : 'transparent',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#F8FAFC';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor =
                      selectedCustomerId === c.id ? '#F0F9FF' : 'transparent';
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: '#0F172A' }}>{c.displayName}</div>
                    <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{c.phone || 'No phone'}</div>
                  </div>
                  {c.netBalance !== undefined && (
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: c.netBalance > 0 ? '#D97706' : '#059669' }}>
                      {formatMoney(Math.abs(c.netBalance))} {c.netBalance > 0 ? (isBengali ? 'বাকি' : 'Due') : ''}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Cart Items List */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {cartItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94A3B8' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🛒</div>
            <div style={{ fontWeight: 600, color: '#64748B', marginBottom: '4px' }}>
              {isBengali ? 'কার্ট খালি আছে' : 'Cart is currently empty'}
            </div>
            <div style={{ fontSize: '0.8rem' }}>
              {isBengali
                ? 'পণ্য তালিকা থেকে যোগ করুন অথবা বারকোড স্ক্যান করুন'
                : 'Select products from catalog or scan a barcode'}
            </div>
          </div>
        ) : (
          cartItems.map((item) => {
            const lineTotal = item.quantity * item.unitPriceMinor - (item.lineDiscountMinor || 0);

            return (
              <div
                key={item.productPublicId}
                style={{
                  backgroundColor: '#F8FAFC',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                      {item.productName}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                      {formatMoney(item.unitPriceMinor)} / {item.unit}
                      {item.sku && ` • SKU: ${item.sku}`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productPublicId)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#94A3B8',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      padding: '0 4px',
                    }}
                    title={isBengali ? 'মুছে ফেলুন' : 'Remove'}
                  >
                    ✕
                  </button>
                </div>

                {/* Quantity Controls & Line Total */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.productPublicId, item.quantity - 1)}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      -
                    </button>

                    <input
                      type="number"
                      min="1"
                      max={item.availableStock && item.productType === 'PHYSICAL' ? item.availableStock : 9999}
                      value={item.quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 1) {
                          onUpdateQuantity(item.productPublicId, val);
                        }
                      }}
                      style={{
                        width: '42px',
                        textAlign: 'center',
                        padding: '4px 2px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.productPublicId, item.quantity + 1)}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      +
                    </button>

                    <input
                      type="number"
                      placeholder={isBengali ? 'ছাড় ৳' : 'Disc ৳'}
                      min="0"
                      value={item.lineDiscountMinor ? item.lineDiscountMinor / 100 : ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        onUpdateLineDiscount(
                          item.productPublicId,
                          isNaN(val) ? 0 : Math.round(val * 100)
                        );
                      }}
                      title={isBengali ? 'আইটেমভিত্তিক ছাড় (৳)' : 'Line discount (৳)'}
                      style={{
                        width: '54px',
                        padding: '3px 4px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.75rem',
                        textAlign: 'right',
                      }}
                    />
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0F172A' }}>
                      {formatMoney(lineTotal)}
                    </div>
                    {item.lineDiscountMinor > 0 && (
                      <div style={{ fontSize: '0.7rem', color: '#EF4444' }}>
                        -{formatMoney(item.lineDiscountMinor)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cart Summary & Checkout Trigger */}
      <div
        style={{
          padding: '16px',
          borderTop: '1px solid #E2E8F0',
          backgroundColor: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {/* Order Discount Input */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
          <span style={{ color: '#64748B' }}>{isBengali ? 'অর্ডার অতিরিক্ত ছাড় (৳):' : 'Order Discount (৳):'}</span>
          <input
            type="number"
            min="0"
            step="1"
            value={discountInput}
            onChange={(e) => {
              setDiscountInput(e.target.value);
              const val = parseFloat(e.target.value);
              onUpdateOrderDiscount(isNaN(val) ? 0 : Math.round(val * 100));
            }}
            placeholder="0"
            style={{
              width: '80px',
              padding: '4px 8px',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              textAlign: 'right',
              fontSize: '0.8rem',
            }}
          />
        </div>

        {/* Totals Breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
            <span>{isBengali ? 'সাবটোটাল:' : 'Subtotal:'}</span>
            <span>{formatMoney(subtotalMinor)}</span>
          </div>

          {discountMinor > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#EF4444' }}>
              <span>{isBengali ? 'মোট ছাড়:' : 'Total Discount:'}</span>
              <span>-{formatMoney(discountMinor)}</span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 800,
              fontSize: '1.15rem',
              color: '#0F172A',
              paddingTop: '6px',
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <span>{isBengali ? 'সর্বমোট প্রদেয়:' : 'Grand Total:'}</span>
            <span style={{ color: '#0284C7' }}>{formatMoney(grandTotalMinor)}</span>
          </div>
        </div>

        {/* Checkout CTA */}
        <button
          type="button"
          disabled={cartItems.length === 0}
          onClick={onProceedToPay}
          style={{
            padding: '14px',
            borderRadius: '12px',
            backgroundColor: cartItems.length > 0 ? '#16C2FF' : '#CBD5E1',
            color: '#FFFFFF',
            border: 'none',
            fontWeight: 800,
            fontSize: '1rem',
            cursor: cartItems.length > 0 ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: cartItems.length > 0 ? '0 4px 14px rgba(22, 194, 255, 0.4)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <span>💳</span>
          <span>{isBengali ? 'পেমেন্টে যান' : 'Proceed to Pay'}</span>
          <span>({formatMoney(grandTotalMinor)})</span>
        </button>
      </div>
    </div>
  );
};
