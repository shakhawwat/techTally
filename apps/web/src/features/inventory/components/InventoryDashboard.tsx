import React, { useState } from 'react';
import { useInventory } from '../hooks/useInventory';
import { OfflineStatusBanner } from '../../../core/offline/components/OfflineStatusBanner';
import { FinancialGuard } from '../../../core/offline/financialGuard';
import { InventorySummaryCard } from './InventorySummaryCard';
import { InventoryActionButtons } from './InventoryActionButtons';
import { ProductTable } from './ProductTable';
import { ProductModal } from './ProductModal';
import { OpeningStockModal } from './OpeningStockModal';
import { StockAdjustmentModal } from './StockAdjustmentModal';
import { CategoryModal } from './CategoryModal';
import { BarcodeLookupModal } from './BarcodeLookupModal';
import { StockMovementsModal } from './StockMovementsModal';
import type { ProductPublic } from '../types/inventory.types';

interface InventoryDashboardProps {
  businessId: string;
  isBengali?: boolean;
}

export const InventoryDashboard: React.FC<InventoryDashboardProps> = ({
  businessId,
  isBengali = true,
}) => {
  const {
    summary,
    products,
    categories,
    movements,
    totalProducts,
    page,
    limit,
    search,
    categoryIdFilter,
    statusFilter,
    loading,
    error,
    setPage,
    setSearch,
    setCategoryIdFilter,
    setStatusFilter,
    refresh,
    createProduct,
    updateProduct,
    archiveProduct,
    createCategory,
    recordOpeningStock,
    recordAdjustment,
    reverseMovement,
    fetchMovements,
  } = useInventory(businessId);

  // Modal visibility states
  const [showProductModal, setShowProductModal] = useState(false);
  const [productToEdit, setProductToEdit] = useState<ProductPublic | null>(null);
  const [showOpeningStockModal, setShowOpeningStockModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [showMovementsModal, setShowMovementsModal] = useState(false);

  const handleEditProduct = (prod: ProductPublic) => {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      alert(isBengali ? guard.messageBn : guard.message);
      return;
    }
    setProductToEdit(prod);
    setShowProductModal(true);
  };

  const handleAdjustProduct = (_prod: ProductPublic) => {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      alert(isBengali ? guard.messageBn : guard.message);
      return;
    }
    // Open adjustment modal pre-selected to this product
    setShowAdjustmentModal(true);
  };

  const handleViewMovementsForProduct = async (productId?: string) => {
    await fetchMovements(productId);
    setShowMovementsModal(true);
  };

  const handleArchive = async (prod: ProductPublic) => {
    const confirmed = window.confirm(
      isBengali
        ? `আপনি কি '${prod.name}' পণ্যটি আর্কাইভ করতে চান?`
        : `Are you sure you want to archive product '${prod.name}'?`
    );
    if (confirmed) {
      try {
        await archiveProduct(prod.id);
      } catch (err: any) {
        alert(err.message || 'Failed to archive');
      }
    }
  };

  const totalStockValuationBdt = summary
    ? `৳${(summary.totalStockValueMinor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '৳0.00';

  const ledgerInventoryBdt = summary
    ? `৳${(summary.ledgerInventoryAssetMinor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '৳0.00';

  return (
    <div
      style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '24px 20px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Offline Status Banner */}
      <OfflineStatusBanner onRefresh={refresh} />

      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.6rem' }}>📦</span>
            <h1
              style={{
                margin: 0,
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#0F172A',
                letterSpacing: '-0.02em',
              }}
            >
              {isBengali ? 'স্টক হিসাব' : 'Stock Accounting'}
            </h1>
          </div>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '0.85rem',
              color: '#64748B',
            }}
          >
            {isBengali
              ? 'আপনার ব্যবসার পণ্য ও স্টকের হিসাব ও মূল্যায়ন'
              : 'Track inventory products, stock levels, and real-time ledger valuations'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#334155',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
            }}
          >
            <span>🔄</span>
            <span>{isBengali ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div
          style={{
            backgroundColor: '#FEE2E2',
            border: '1px solid #FCA5A5',
            color: '#DC2626',
            padding: '12px 16px',
            borderRadius: '10px',
            fontSize: '0.85rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            style={{
              background: 'none',
              border: 'underline',
              color: '#DC2626',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'আবার চেষ্টা করুন' : 'Retry'}
          </button>
        </div>
      )}

      {/* GL Reconciliation Status Banner */}
      {summary && (
        <div
          style={{
            backgroundColor: summary.isReconciled ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
            border: summary.isReconciled ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '12px',
            padding: '12px 18px',
            marginBottom: '16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.1rem' }}>{summary.isReconciled ? '✅' : '⚠️'}</span>
            <span
              style={{
                fontSize: '0.85rem',
                fontWeight: 700,
                color: summary.isReconciled ? '#065F46' : '#991B1B',
              }}
            >
              {summary.isReconciled
                ? isBengali
                  ? 'জেনারেল লেজার ও স্টক মূল্যায়ন সম্পূর্ণ সমন্বিত (Reconciled)'
                  : 'Authoritative General Ledger and Inventory Valuation are Fully Reconciled'
                : isBengali
                ? 'সতর্কতা: লেজার ব্যালেন্স ও ইনভেন্টরি মূল্যায়নে অমিল রয়েছে'
                : 'Warning: Discrepancy between Ledger Account 1200 and Inventory Stock Valuation'}
            </span>
          </div>

          <div style={{ fontSize: '0.8rem', color: '#334155' }}>
            <span style={{ color: '#64748B' }}>{isBengali ? 'স্টক মূল্য:' : 'Stock Value:'} </span>
            <strong style={{ color: '#0F172A' }}>{totalStockValuationBdt}</strong>
            <span style={{ margin: '0 8px', color: '#CBD5E1' }}>|</span>
            <span style={{ color: '#64748B' }}>{isBengali ? 'লেজার (1200):' : 'Ledger (1200):'} </span>
            <strong style={{ color: '#0F172A' }}>{ledgerInventoryBdt}</strong>
          </div>
        </div>
      )}

      {/* 4 Summary Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '14px',
          marginBottom: '8px',
        }}
      >
        <InventorySummaryCard
          title={isBengali ? 'মোট পণ্য' : 'Total Products'}
          value={summary ? summary.totalProducts.toString() : '0'}
          subtitle={summary ? (isBengali ? `${summary.activeProducts} টি সক্রিয় পণ্য` : `${summary.activeProducts} active items`) : undefined}
          type="products"
        />

        <InventorySummaryCard
          title={isBengali ? 'মোট স্টক মূল্য' : 'Total Stock Value'}
          value={totalStockValuationBdt}
          subtitle={isBengali ? 'গড় ব্যয়মূল্য ভিত্তিক (WAC)' : 'Weighted Average Cost'}
          type="valuation"
        />

        <InventorySummaryCard
          title={isBengali ? 'কম স্টক' : 'Low Stock'}
          value={summary ? summary.lowStockCount.toString() : '0'}
          subtitle={summary && summary.lowStockCount > 0 ? (isBengali ? 'পুনরায় ক্রয় প্রয়োজন' : 'Reorder recommended') : undefined}
          type="low_stock"
          onClick={() => setStatusFilter(statusFilter === 'LOW_STOCK' ? '' : 'LOW_STOCK')}
        />

        <InventorySummaryCard
          title={isBengali ? 'স্টক শেষ' : 'Out of Stock'}
          value={summary ? summary.outOfStockCount.toString() : '0'}
          subtitle={summary && summary.outOfStockCount > 0 ? (isBengali ? 'মজুদ শূন্য পণ্য' : 'Zero items on hand') : undefined}
          type="out_of_stock"
        />
      </div>

      {/* Quick Action Buttons */}
      <InventoryActionButtons
        onAddProduct={() => {
          setProductToEdit(null);
          setShowProductModal(true);
        }}
        onOpeningStock={() => setShowOpeningStockModal(true)}
        onStockAdjustment={() => setShowAdjustmentModal(true)}
        onAddCategory={() => setShowCategoryModal(true)}
        onBarcodeLookup={() => setShowBarcodeModal(true)}
        onViewMovements={() => handleViewMovementsForProduct()}
        isBengali={isBengali}
      />

      {/* Master Products Table */}
      <ProductTable
        products={products}
        categories={categories}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        categoryIdFilter={categoryIdFilter}
        onCategoryFilterChange={setCategoryIdFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        page={page}
        totalProducts={totalProducts}
        limit={limit}
        onPageChange={setPage}
        onEditProduct={handleEditProduct}
        onAdjustProduct={handleAdjustProduct}
        onViewMovements={handleViewMovementsForProduct}
        onArchiveProduct={handleArchive}
        isBengali={isBengali}
      />

      {/* Modals */}
      <ProductModal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        onSubmitCreate={createProduct}
        onSubmitUpdate={updateProduct}
        productToEdit={productToEdit}
        categories={categories}
        isBengali={isBengali}
      />

      <OpeningStockModal
        isOpen={showOpeningStockModal}
        onClose={() => setShowOpeningStockModal(false)}
        onSubmit={recordOpeningStock}
        products={products}
        isBengali={isBengali}
      />

      <StockAdjustmentModal
        isOpen={showAdjustmentModal}
        onClose={() => setShowAdjustmentModal(false)}
        onSubmit={recordAdjustment}
        products={products}
        isBengali={isBengali}
      />

      <CategoryModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onSubmit={createCategory}
        categories={categories}
        isBengali={isBengali}
      />

      <BarcodeLookupModal
        isOpen={showBarcodeModal}
        onClose={() => setShowBarcodeModal(false)}
        products={products}
        onSelectProduct={(p) => handleAdjustProduct(p)}
        isBengali={isBengali}
      />

      <StockMovementsModal
        isOpen={showMovementsModal}
        onClose={() => setShowMovementsModal(false)}
        movements={movements}
        onReverseMovement={reverseMovement}
        isBengali={isBengali}
      />
    </div>
  );
};
