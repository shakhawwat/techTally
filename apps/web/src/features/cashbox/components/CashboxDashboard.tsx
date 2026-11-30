import React, { useState } from 'react';
import { useCashbox } from '../hooks/useCashbox';
import { CashSummaryCard } from './CashSummaryCard';
import { CashActionButtons } from './CashActionButtons';
import { CashInModal } from './CashInModal';
import { CashOutModal } from './CashOutModal';
import { OwnerCapitalModal } from './OwnerCapitalModal';
import { CashTransferModal } from './CashTransferModal';
import { CashSessionModal } from './CashSessionModal';
import { CashTransactionTable } from './CashTransactionTable';

interface CashboxDashboardProps {
  businessId: string;
  isBengali: boolean;
}

export const CashboxDashboard: React.FC<CashboxDashboardProps> = ({
  businessId,
  isBengali,
}) => {
  const {
    summary,
    transactions,
    categories,
    error,
    refresh,
  } = useCashbox(businessId);

  // Modal visibility states
  const [modalType, setModalType] = useState<
    'NONE' | 'CASH_IN' | 'CASH_OUT' | 'OWNER_DEP' | 'OWNER_WDR' | 'TRANSFER' | 'SESSION'
  >('NONE');

  const formatTk = (poisha: number) => {
    return `৳${(poisha / 100).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const activeSession = summary?.activeSession || null;
  const isSessionOpen = !!activeSession;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 8px' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {isBengali ? 'ক্যাশবক্স' : 'Cashbox'}
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 700,
                backgroundColor: isSessionOpen ? 'rgba(16, 185, 129, 0.1)' : 'rgba(100, 116, 139, 0.1)',
                color: isSessionOpen ? '#059669' : '#64748B',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: isSessionOpen ? '#10B981' : '#94A3B8',
                }}
              />
              {isSessionOpen
                ? isBengali ? 'ড্রয়ার সেশন চালু' : 'Drawer Open'
                : isBengali ? 'ড্রয়ার সেশন বন্ধ' : 'Drawer Closed'}
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: '#64748B', margin: '4px 0 0 0' }}>
            {isBengali ? 'আপনার ব্যবসার নগদ টাকার হিসাব' : 'Daily cash ledger & drawer reconciliation'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => refresh()}
          style={{
            padding: '8px 14px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            color: '#475569',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span>🔄</span>
          <span>{isBengali ? 'রিফ্রেশ' : 'Refresh'}</span>
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '12px',
            color: '#DC2626',
            fontSize: '0.875rem',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      {/* 4 Core Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <CashSummaryCard
          title={isBengali ? 'বর্তমান নগদ' : 'Current Cash Balance'}
          amountFormatted={formatTk(summary?.currentCashBalancePoisha || 0)}
          subtitle={isBengali ? 'জেনারেল লেজার অনুসারী আসল ক্যাশ' : 'Authoritative General Ledger Account 1000'}
          type="balance"
        />
        <CashSummaryCard
          title={isBengali ? 'আজকের জমা' : "Today's Cash In"}
          amountFormatted={formatTk(summary?.todayInflowPoisha || 0)}
          subtitle={isBengali ? 'খাতা কালেকশন ও সরাসরি ক্যাশ বিক্রি' : 'Collections & Cash Sales'}
          type="inflow"
        />
        <CashSummaryCard
          title={isBengali ? 'আজকের খরচ' : "Today's Cash Out"}
          amountFormatted={formatTk(summary?.todayOutflowPoisha || 0)}
          subtitle={isBengali ? 'সাপ্লায়ার পেমেন্ট ও পেটি ক্যাশ' : 'Supplier payments & Petty expenses'}
          type="outflow"
        />
        <CashSummaryCard
          title={isBengali ? 'আজকের নিট পরিবর্তন' : "Today's Net Change"}
          amountFormatted={formatTk(summary?.todayNetCashflowPoisha || 0)}
          subtitle={isBengali ? 'আজকের জমা - আজকের খরচ' : 'Today Net = Inflow - Outflow'}
          type="net"
        />
      </div>

      {/* Drawer Shift Alert / Status Banner */}
      {activeSession && (
        <div
          style={{
            backgroundColor: 'rgba(22, 194, 255, 0.08)',
            border: '1px solid #16C2FF',
            borderRadius: '12px',
            padding: '14px 18px',
            marginBottom: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
              {isBengali ? `সেশন #${activeSession.sessionNumber} চলমান` : `Session #${activeSession.sessionNumber} Active`}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px' }}>
              {isBengali
                ? `সকালে গণনা করা শুরুর ক্যাশ: ${formatTk(activeSession.openingCountedPoisha)} • শুরু: ${new Date(activeSession.openedAt).toLocaleTimeString()}`
                : `Opening Counted Cash: ${formatTk(activeSession.openingCountedPoisha)} • Opened: ${new Date(activeSession.openedAt).toLocaleTimeString()}`}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalType('SESSION')}
            style={{
              padding: '6px 14px',
              backgroundColor: '#D97706',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {isBengali ? 'দিনের হিসাব বন্ধ করুন' : 'Close Day Session'}
          </button>
        </div>
      )}

      {/* Quick Action Buttons */}
      <CashActionButtons
        onCashIn={() => setModalType('CASH_IN')}
        onCashOut={() => setModalType('CASH_OUT')}
        onOwnerDeposit={() => setModalType('OWNER_DEP')}
        onOwnerWithdrawal={() => setModalType('OWNER_WDR')}
        onTransfer={() => setModalType('TRANSFER')}
        onManageSession={() => setModalType('SESSION')}
        isSessionOpen={isSessionOpen}
        isBengali={isBengali}
      />

      {/* Transactions Table */}
      <CashTransactionTable
        businessId={businessId}
        transactions={transactions}
        isBengali={isBengali}
        onRefresh={refresh}
      />

      {/* Modals */}
      <CashInModal
        businessId={businessId}
        isOpen={modalType === 'CASH_IN'}
        onClose={() => setModalType('NONE')}
        onSuccess={refresh}
        isBengali={isBengali}
      />

      <CashOutModal
        businessId={businessId}
        isOpen={modalType === 'CASH_OUT'}
        categories={categories}
        onClose={() => setModalType('NONE')}
        onSuccess={refresh}
        isBengali={isBengali}
      />

      <OwnerCapitalModal
        businessId={businessId}
        isOpen={modalType === 'OWNER_DEP' || modalType === 'OWNER_WDR'}
        type={modalType === 'OWNER_DEP' ? 'DEPOSIT' : 'WITHDRAWAL'}
        onClose={() => setModalType('NONE')}
        onSuccess={refresh}
        isBengali={isBengali}
      />

      <CashTransferModal
        businessId={businessId}
        isOpen={modalType === 'TRANSFER'}
        onClose={() => setModalType('NONE')}
        onSuccess={refresh}
        isBengali={isBengali}
      />

      <CashSessionModal
        businessId={businessId}
        isOpen={modalType === 'SESSION'}
        activeSession={activeSession}
        currentGlBalancePoisha={summary?.currentCashBalancePoisha || 0}
        onClose={() => setModalType('NONE')}
        onSuccess={refresh}
        isBengali={isBengali}
      />
    </div>
  );
};
