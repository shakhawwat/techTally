import React, { useState } from 'react';
import { useKhata } from '../hooks/useKhata';
import { translations, Language } from '../../../core/i18n';
import { KhataSummaryCard } from './KhataSummaryCard';
import { QuickTransactionActions } from './QuickTransactionActions';
import { ContactDirectoryView } from './ContactDirectoryView';
import { KhataErrorState } from './KhataErrorState';
import { CreditSaleModal } from './CreditSaleModal';
import { CustomerCollectionModal } from './CustomerCollectionModal';
import { CreditPurchaseModal } from './CreditPurchaseModal';
import { SupplierPaymentModal } from './SupplierPaymentModal';
import { BusinessToolsGrid } from './BusinessToolsGrid';

export interface KhataDashboardProps {
  businessId: string;
  lang: Language;
  onSwitchBusiness?: () => void;
  onOpenCashbox?: () => void;
  onOpenInventory?: () => void;
}

export const KhataDashboard: React.FC<KhataDashboardProps> = ({
  businessId,
  lang,
  onSwitchBusiness,
  onOpenCashbox,
  onOpenInventory,
}) => {
  const t = translations[lang];
  const isBn = lang === 'bn';

  const {
    summary,
    contacts,
    selectedContact,
    setSelectedContact,
    filterType,
    setFilterType,
    searchQuery,
    setSearchQuery,
    isLoading,
    error,
    refreshAll,
  } = useKhata(businessId);

  // Quick action modals
  const [activeModal, setActiveModal] = useState<
    'SALE' | 'COLLECTION' | 'PURCHASE' | 'PAYMENT' | null
  >(null);

  return (
    <div className="khata-container" data-testid="khata-dashboard">
      {/* 1. Header Section */}
      <div className="khata-header">
        <div className="khata-header-row">
          <div>
            <h1 className="khata-title">{t.khataHeaderTitle || 'ডিজিটাল খাতা'}</h1>
            <p className="khata-subtitle">
              {t.khataHeaderSubtitle || 'আপনার ব্যবসার দেনা-পাওনার হিসাব'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. 8 Business Shortcuts Grid (Screen A) */}
      <BusinessToolsGrid
        lang={lang}
        onSwitchBusiness={onSwitchBusiness}
        onOpenCashbox={onOpenCashbox}
        onOpenInventory={onOpenInventory}
      />

      {/* 3. Top Summary Metrics Grid */}
      <div className="khata-summary-grid">
        {/* Total Receivable — মোট পাবো */}
        <KhataSummaryCard
          label={t.khataTotalReceivable}
          amountMinor={summary?.totalReceivableMinor ?? 0}
          isBengali={isBn}
          count={summary?.customerCount ?? 0}
          countLabel={t.khataCustomers}
          subtitle={t.khataReceivableSubtitle}
          variant="receivable"
        />

        {/* Total Payable — মোট দেবো */}
        <KhataSummaryCard
          label={t.khataTotalPayable}
          amountMinor={summary?.totalPayableMinor ?? 0}
          isBengali={isBn}
          count={summary?.supplierCount ?? 0}
          countLabel={t.khataSuppliers}
          subtitle={t.khataPayableSubtitle}
          variant="payable"
        />

        {/* Net Position — নিট অবস্থান / নীট ব্যালেন্স */}
        <KhataSummaryCard
          label={t.khataNetBalance}
          amountMinor={summary?.netBalanceMinor ?? 0}
          isBengali={isBn}
          count={summary?.activeContactsCount ?? 0}
          countLabel={t.khataActiveBadge || 'সক্রিয়'}
          subtitle={`${t.khataNetPosition || 'নিট অবস্থান'} • ${t.khataNetSubtitle || ''}`}
          variant="net"
        />
      </div>

      {/* 3. Quick Action Buttons */}
      <QuickTransactionActions
        lang={lang}
        onCreditSale={() => setActiveModal('SALE')}
        onCustomerPayment={() => setActiveModal('COLLECTION')}
        onCreditPurchase={() => setActiveModal('PURCHASE')}
        onSupplierPayment={() => setActiveModal('PAYMENT')}
      />

      {/* 4. Error Display (if fetch failed) */}
      {error && !isLoading && (
        <KhataErrorState error={error} lang={lang} onRetry={refreshAll} />
      )}

      {/* 5. Contact Directory / Ledger Statement View */}
      <ContactDirectoryView
        businessId={businessId}
        lang={lang}
        contacts={contacts}
        selectedContact={selectedContact}
        onSelectContact={setSelectedContact}
        filterType={filterType}
        onFilterChange={setFilterType}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isLoading={isLoading}
        onRefresh={refreshAll}
      />

      {/* 6. Quick Action Modals */}
      {activeModal === 'SALE' && (
        <CreditSaleModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null);
            refreshAll();
          }}
        />
      )}

      {activeModal === 'COLLECTION' && (
        <CustomerCollectionModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null);
            refreshAll();
          }}
        />
      )}

      {activeModal === 'PURCHASE' && (
        <CreditPurchaseModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null);
            refreshAll();
          }}
        />
      )}

      {activeModal === 'PAYMENT' && (
        <SupplierPaymentModal
          businessId={businessId}
          lang={lang}
          contacts={contacts}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null);
            refreshAll();
          }}
        />
      )}
    </div>
  );
};
