import React from 'react';

interface CashActionButtonsProps {
  onCashIn: () => void;
  onCashOut: () => void;
  onOwnerDeposit: () => void;
  onOwnerWithdrawal: () => void;
  onTransfer: () => void;
  onManageSession: () => void;
  isSessionOpen: boolean;
  isBengali: boolean;
}

export const CashActionButtons: React.FC<CashActionButtonsProps> = ({
  onCashIn,
  onCashOut,
  onOwnerDeposit,
  onOwnerWithdrawal,
  onTransfer,
  onManageSession,
  isSessionOpen,
  isBengali,
}) => {
  const actions = [
    {
      id: 'cash-in',
      label: isBengali ? 'টাকা জমা' : 'Cash In',
      desc: isBengali ? 'নগদ বিক্রি বা জমা' : 'Sales / Income',
      icon: '📥',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.08)',
      onClick: onCashIn,
    },
    {
      id: 'cash-out',
      label: isBengali ? 'টাকা খরচ' : 'Cash Out',
      desc: isBengali ? 'দোকানের পেটি খরচ' : 'Petty Expense',
      icon: '📤',
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.08)',
      onClick: onCashOut,
    },
    {
      id: 'owner-deposit',
      label: isBengali ? 'মালিকের জমা' : 'Owner Deposit',
      desc: isBengali ? 'মূলধন বিনিয়োগ' : 'Capital Injection',
      icon: '💼',
      color: '#0284C7',
      bg: 'rgba(2, 132, 199, 0.08)',
      onClick: onOwnerDeposit,
    },
    {
      id: 'owner-withdrawal',
      label: isBengali ? 'মালিকের উত্তোলন' : 'Owner Drawing',
      desc: isBengali ? 'ব্যক্তিগত খরচ' : 'Personal Withdrawal',
      icon: '🏧',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.08)',
      onClick: onOwnerWithdrawal,
    },
    {
      id: 'transfer',
      label: isBengali ? 'ব্যাংক ট্রান্সফার' : 'Bank Transfer',
      desc: isBengali ? 'ক্যাশ ⇄ ব্যাংক' : 'Cash ⇄ Bank',
      icon: '🏦',
      color: '#6366F1',
      bg: 'rgba(99, 102, 241, 0.08)',
      onClick: onTransfer,
    },
    {
      id: 'session',
      label: isSessionOpen
        ? isBengali ? 'দিনের হিসাব বন্ধ' : 'Close Day Session'
        : isBengali ? 'দিনের হিসাব শুরু' : 'Open Day Session',
      desc: isSessionOpen
        ? isBengali ? 'ড্রয়ার ক্যাশ গণনা' : 'Reconciliation & Count'
        : isBengali ? 'সকালের ক্যাশ মিলান' : 'Morning Shift Count',
      icon: isSessionOpen ? '🔒' : '🔓',
      color: isSessionOpen ? '#D97706' : '#16C2FF',
      bg: isSessionOpen ? 'rgba(217, 119, 6, 0.08)' : 'rgba(22, 194, 255, 0.08)',
      onClick: onManageSession,
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '12px',
        marginBottom: '24px',
      }}
    >
      {actions.map((act) => (
        <button
          key={act.id}
          type="button"
          onClick={act.onClick}
          data-testid={`action-${act.id}`}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: act.bg,
              color: act.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              flexShrink: 0,
            }}
          >
            {act.icon}
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0F172A' }}>
              {act.label}
            </div>
            <div style={{ fontSize: '0.725rem', color: '#64748B', marginTop: '2px' }}>
              {act.desc}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};
