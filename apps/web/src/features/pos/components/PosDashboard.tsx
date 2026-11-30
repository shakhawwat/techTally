import React, { useState, useEffect, useCallback } from 'react';
import { OfflineStatusBanner } from '../../../core/offline/components/OfflineStatusBanner';
import { FinancialGuard } from '../../../core/offline/financialGuard';
import type {
  POSProductLookupItem,
  POSCartCalculationResult,
  POSCheckoutPublic,
  POSReceiptPublic,
  POSSessionPublic,
  POSTerminalPublic,
} from '@techytally/contracts';
import { POSCheckoutType } from '@techytally/contracts';
import { posApiService } from '../services/posApiService';
import { ProductCatalog } from './ProductCatalog';
import { BarcodeSearch } from './BarcodeSearch';
import { CartPanel, CartItemDraft } from './CartPanel';
import { PaymentModal } from './PaymentModal';
import { CheckoutSuccessModal } from './CheckoutSuccessModal';
import { ReceiptModal } from './ReceiptModal';
import { PosHistoryView } from './PosHistoryView';
import { PosReportsView } from './PosReportsView';
import { PosSessionModal } from './PosSessionModal';

interface PosDashboardProps {
  businessId: string;
  businessName: string;
  isBengali: boolean;
}

export const PosDashboard: React.FC<PosDashboardProps> = ({
  businessId,
  businessName,
  isBengali,
}) => {
  // Navigation View State
  const [activeView, setActiveView] = useState<'checkout' | 'history' | 'reports'>('checkout');

  // Product Catalog State
  const [products, setProducts] = useState<POSProductLookupItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);

  // Cart State
  const [cartItems, setCartItems] = useState<CartItemDraft[]>([]);
  const [orderDiscountMinor, setOrderDiscountMinor] = useState(0);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [calculationResult, setCalculationResult] = useState<POSCartCalculationResult | null>(null);

  // Terminal & Shift Session State
  const [terminals, setTerminals] = useState<POSTerminalPublic[]>([]);
  const [activeSession, setActiveSession] = useState<POSSessionPublic | null>(null);
  const [showSessionModal, setShowSessionModal] = useState(false);

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [confirmedCheckout, setConfirmedCheckout] = useState<POSCheckoutPublic | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [receiptToView, setReceiptToView] = useState<POSReceiptPublic | POSCheckoutPublic | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Execution & Notifications
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Load Products
  const loadProducts = useCallback(
    async (q?: string) => {
      setIsLoadingProducts(true);
      try {
        const res = await posApiService.searchProducts(businessId, { q, limit: 100 });
        if (res.success && res.data) {
          setProducts(res.data);
        }
      } catch (err) {
        console.error('Failed to load POS products', err);
      } finally {
        setIsLoadingProducts(false);
      }
    },
    [businessId]
  );

  // Load Session & Terminals
  const loadSessionAndTerminals = useCallback(async () => {
    try {
      const [termRes, sesRes] = await Promise.all([
        posApiService.listTerminals(businessId),
        posApiService.getActiveSession(businessId),
      ]);
      if (termRes.success && termRes.data) {
        setTerminals(termRes.data);
      }
      if (sesRes.success) {
        setActiveSession(sesRes.data || null);
      }
    } catch (err) {
      console.error('Failed to load terminals or session', err);
    }
  }, [businessId]);

  useEffect(() => {
    loadProducts(searchQuery);
  }, [loadProducts, searchQuery]);

  useEffect(() => {
    loadSessionAndTerminals();
  }, [loadSessionAndTerminals]);

  // Recalculate cart preview via server
  useEffect(() => {
    if (cartItems.length === 0) {
      setCalculationResult(null);
      return;
    }

    const timer = setTimeout(() => {
      posApiService
        .calculateCart(businessId, {
          lineItems: cartItems.map((it) => ({
            productPublicId: it.productPublicId,
            productName: it.productName,
            sku: it.sku,
            quantity: it.quantity,
            unit: it.unit,
            unitPriceMinor: it.unitPriceMinor,
            lineDiscountMinor: it.lineDiscountMinor || 0,
          })),
          discountMinor: orderDiscountMinor,
          customerPublicId: selectedCustomerId,
        })
        .then((res) => {
          if (res.success && res.data) {
            setCalculationResult(res.data);
          }
        })
        .catch(() => {});
    }, 150);

    return () => clearTimeout(timer);
  }, [businessId, cartItems, orderDiscountMinor, selectedCustomerId]);

  // Add Product to Cart
  const handleAddToCart = (product: POSProductLookupItem) => {
    if (product.productType === 'PHYSICAL' && product.availableStock <= 0) {
      showToast(isBengali ? 'পণ্যটির স্টক নেই!' : 'Product is out of stock!', 'error');
      return;
    }

    setCartItems((prev) => {
      const existingIdx = prev.findIndex((it) => it.productPublicId === product.id);
      if (existingIdx >= 0) {
        const item = prev[existingIdx];
        if (
          item.productType === 'PHYSICAL' &&
          item.availableStock !== undefined &&
          item.quantity + 1 > item.availableStock
        ) {
          showToast(
            isBengali ? 'মজুদ পরিমাণের চেয়ে বেশি বিক্রি করা সম্ভব নয়' : 'Cannot exceed available stock',
            'error'
          );
          return prev;
        }

        const updated = [...prev];
        updated[existingIdx] = {
          ...item,
          quantity: item.quantity + 1,
        };
        return updated;
      }

      return [
        ...prev,
        {
          productPublicId: product.id,
          productName: product.name,
          sku: product.sku,
          quantity: 1,
          unit: product.unit,
          unitPriceMinor: product.sellingPriceMinor,
          lineDiscountMinor: 0,
          availableStock: product.availableStock,
          productType: product.productType,
        },
      ];
    });
  };

  // Barcode / SKU Scan Action
  const handleBarcodeScan = async (code: string) => {
    setIsLoadingProducts(true);
    try {
      const res = await posApiService.searchProducts(businessId, { q: code, limit: 10 });
      if (res.success && res.data && res.data.length > 0) {
        const matched =
          res.data.find(
            (p) =>
              p.barcode?.toLowerCase() === code.toLowerCase() ||
              p.sku?.toLowerCase() === code.toLowerCase()
          ) || res.data[0];

        handleAddToCart(matched);
        showToast(
          isBengali ? `কার্টে যোগ হয়েছে: ${matched.name}` : `Added to cart: ${matched.name}`,
          'success'
        );
      } else {
        showToast(isBengali ? 'পণ্য পাওয়া যায়নি!' : 'No product found for barcode', 'error');
      }
    } catch {
      showToast(isBengali ? 'স্ক্যান অনুসন্ধানে ত্রুটি' : 'Scan search failed', 'error');
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveItem(productId);
      return;
    }

    setCartItems((prev) =>
      prev.map((it) => {
        if (it.productPublicId === productId) {
          if (
            it.productType === 'PHYSICAL' &&
            it.availableStock !== undefined &&
            quantity > it.availableStock
          ) {
            showToast(isBengali ? 'মজুদ পরিমাণের চেয়ে বেশি দেওয়া সম্ভব নয়' : 'Exceeds stock on hand', 'error');
            return it;
          }
          return { ...it, quantity };
        }
        return it;
      })
    );
  };

  const handleUpdateLineDiscount = (productId: string, discountMinor: number) => {
    setCartItems((prev) =>
      prev.map((it) =>
        it.productPublicId === productId ? { ...it, lineDiscountMinor: discountMinor } : it
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((it) => it.productPublicId !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
    setOrderDiscountMinor(0);
    setCalculationResult(null);
  };

  // Confirm Checkout Execution
  const handleConfirmCheckout = async (data: {
    checkoutType: POSCheckoutType;
    amountTenderedMinor?: number;
    notes?: string;
    idempotencyKey: string;
  }) => {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      showToast(isBengali ? guard.messageBn : guard.message, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await posApiService.checkout(
        businessId,
        {
          terminalPublicId: terminals[0]?.id || undefined,
          sessionPublicId: activeSession?.id || undefined,
          customerPublicId: selectedCustomerId || undefined,
          checkoutType: data.checkoutType,
          lineItems: cartItems.map((it) => ({
            productPublicId: it.productPublicId,
            productName: it.productName,
            sku: it.sku,
            quantity: it.quantity,
            unit: it.unit,
            unitPriceMinor: it.unitPriceMinor,
            lineDiscountMinor: it.lineDiscountMinor || 0,
          })),
          discountMinor: orderDiscountMinor,
          amountTenderedMinor: data.amountTenderedMinor,
          notes: data.notes,
        },
        data.idempotencyKey
      );

      if (res.success && res.data) {
        setConfirmedCheckout(res.data);
        setShowPaymentModal(false);
        setShowSuccessModal(true);
        handleClearCart();
        loadProducts(); // refresh live stocks
        loadSessionAndTerminals(); // refresh session counters
        showToast(
          isBengali
            ? `চেকআউট সফল! রসিদ নম্বর: ${res.data.receiptNumber}`
            : `Sale confirmed! Receipt: ${res.data.receiptNumber}`,
          'success'
        );
      } else {
        showToast(res.error?.message || 'Checkout failed', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Checkout failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 120px)',
        minHeight: '600px',
        gap: '16px',
      }}
    >
      {/* Offline Status Banner */}
      <OfflineStatusBanner onRefresh={loadProducts} />

      {/* Toast Notification Banner */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            backgroundColor: notification.type === 'success' ? '#059669' : '#DC2626',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            zIndex: 10000,
            fontWeight: 700,
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>{notification.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{notification.message}</span>
        </div>
      )}

      {/* Top Header & Sub-Navigation */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div>
            <h1 style={{ margin: '0 0 2px 0', fontSize: '1.3rem', fontWeight: 900, color: '#0F172A' }}>
              ⚡ {isBengali ? 'পয়েন্ট অব সেল (POS)' : 'Point of Sale (POS)'}
            </h1>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
              {businessName} • {terminals[0]?.terminalName || 'Counter 1'}
            </div>
          </div>

          {/* Active Session Status Pill */}
          <button
            type="button"
            onClick={() => setShowSessionModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: activeSession ? '#A7F3D0' : '#FCD34D',
              backgroundColor: activeSession ? '#ECFDF5' : '#FEF3C7',
              color: activeSession ? '#065F46' : '#92400E',
            }}
          >
            <span>{activeSession ? '🟢' : '🟡'}</span>
            <span>
              {activeSession
                ? (isBengali ? 'শিফট সক্রিয়' : 'Shift Active')
                : (isBengali ? 'শিফট শুরু করুন' : 'Shift Closed')}
            </span>
            <span style={{ fontSize: '0.7rem' }}>⚙️</span>
          </button>
        </div>

        {/* View Tabs */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setActiveView('checkout')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              border: '1px solid',
              borderColor: activeView === 'checkout' ? '#16C2FF' : '#E2E8F0',
              backgroundColor: activeView === 'checkout' ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
              color: activeView === 'checkout' ? '#0284C7' : '#64748B',
            }}
          >
            ⚡ {isBengali ? 'কাউন্টার চেকআউট' : 'Checkout'}
          </button>

          <button
            type="button"
            onClick={() => setActiveView('history')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              border: '1px solid',
              borderColor: activeView === 'history' ? '#16C2FF' : '#E2E8F0',
              backgroundColor: activeView === 'history' ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
              color: activeView === 'history' ? '#0284C7' : '#64748B',
            }}
          >
            📜 {isBengali ? 'বিক্রয় ইতিহাস' : 'Sales History'}
          </button>

          <button
            type="button"
            onClick={() => setActiveView('reports')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              border: '1px solid',
              borderColor: activeView === 'reports' ? '#16C2FF' : '#E2E8F0',
              backgroundColor: activeView === 'reports' ? 'rgba(22, 194, 255, 0.12)' : '#FFFFFF',
              color: activeView === 'reports' ? '#0284C7' : '#64748B',
            }}
          >
            📊 {isBengali ? 'দৈনিক রিপোর্ট' : 'Daily Reports'}
          </button>
        </div>
      </div>

      {/* View Content Switching */}
      {activeView === 'checkout' && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            minHeight: 0,
          }}
        >
          {/* Quick Barcode Scanner Bar */}
          <BarcodeSearch
            isBengali={isBengali}
            onScan={handleBarcodeScan}
            isLoading={isLoadingProducts}
          />

          {/* Core 2-Column POS Layout */}
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: 'minmax(320px, 1.4fr) minmax(320px, 1fr)',
              gap: '16px',
              minHeight: 0,
            }}
          >
            {/* Left: Product Catalog */}
            <div style={{ height: '100%', minHeight: 0 }}>
              <ProductCatalog
                products={products}
                isLoading={isLoadingProducts}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectProduct={handleAddToCart}
                isBengali={isBengali}
              />
            </div>

            {/* Right: Smart Cart Panel */}
            <div style={{ height: '100%', minHeight: 0 }}>
              <CartPanel
                businessId={businessId}
                cartItems={cartItems}
                orderDiscountMinor={orderDiscountMinor}
                onUpdateQuantity={handleUpdateQuantity}
                onUpdateLineDiscount={handleUpdateLineDiscount}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onUpdateOrderDiscount={setOrderDiscountMinor}
                selectedCustomerId={selectedCustomerId}
                onSelectCustomer={setSelectedCustomerId}
                calculationResult={calculationResult}
                onProceedToPay={() => setShowPaymentModal(true)}
                isBengali={isBengali}
              />
            </div>
          </div>
        </div>
      )}

      {activeView === 'history' && (
        <div style={{ flex: 1, minHeight: 0 }}>
          <PosHistoryView
            businessId={businessId}
            isBengali={isBengali}
            onViewReceipt={(tx) => {
              setReceiptToView(tx);
              setShowReceiptModal(true);
            }}
          />
        </div>
      )}

      {activeView === 'reports' && (
        <div style={{ flex: 1, minHeight: 0 }}>
          <PosReportsView businessId={businessId} isBengali={isBengali} />
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <PaymentModal
          grandTotalMinor={
            calculationResult?.totalMinor ??
            Math.max(
              0,
              cartItems.reduce((acc, it) => acc + it.quantity * it.unitPriceMinor, 0) -
                (cartItems.reduce((acc, it) => acc + (it.lineDiscountMinor || 0), 0) +
                  orderDiscountMinor)
            )
          }
          selectedCustomerId={selectedCustomerId}
          customerName={
            selectedCustomerId ? 'Selected Customer' : null
          }
          isBengali={isBengali}
          isSubmitting={isSubmitting}
          onConfirmCheckout={handleConfirmCheckout}
          onClose={() => setShowPaymentModal(false)}
        />
      )}

      {/* Checkout Success Modal */}
      {showSuccessModal && confirmedCheckout && (
        <CheckoutSuccessModal
          checkout={confirmedCheckout}
          isBengali={isBengali}
          onViewReceipt={() => {
            setReceiptToView(confirmedCheckout);
            setShowSuccessModal(false);
            setShowReceiptModal(true);
          }}
          onNewSale={() => setShowSuccessModal(false)}
        />
      )}

      {/* Printable Receipt Modal */}
      {showReceiptModal && (
        <ReceiptModal
          checkout={receiptToView as POSCheckoutPublic}
          businessName={businessName}
          isBengali={isBengali}
          onClose={() => setShowReceiptModal(false)}
        />
      )}

      {/* Shift Session Modal */}
      {showSessionModal && (
        <PosSessionModal
          businessId={businessId}
          activeSession={activeSession}
          terminals={terminals}
          isBengali={isBengali}
          onSessionUpdated={setActiveSession}
          onClose={() => setShowSessionModal(false)}
        />
      )}
    </div>
  );
};
