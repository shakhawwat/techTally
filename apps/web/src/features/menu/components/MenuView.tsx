import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useBusiness } from '../../../context/BusinessContext';
import { useLanguage } from '../../../context/LanguageContext';

interface MenuViewProps {
  onSwitchBusiness: () => void;
  onAddBusiness: () => void;
  onNavigateToKhata: () => void;
  onNavigateToCashbox: () => void;
  onNavigateToReports?: () => void;
  onLogout: () => void;
  onLogoutAll: () => void;
}

export const MenuView: React.FC<MenuViewProps> = ({
  onSwitchBusiness,
  onAddBusiness,
  onNavigateToKhata,
  onNavigateToCashbox,
  onNavigateToReports,
  onLogout,
  onLogoutAll,
}) => {
  const { user } = useAuth();
  const { activeBusiness, activeMembership } = useBusiness();
  const { t, language, setLanguage } = useLanguage();
  const isBn = language === 'bn';

  const [activeModal, setActiveModal] = useState<{
    title: string;
    subtitle?: string;
    badge?: string;
    content: string;
  } | null>(null);

  const [showProModal, setShowProModal] = useState(false);
  const [proSuccess, setProSuccess] = useState(false);

  return (
    <div
      style={{
        maxWidth: '900px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
      data-testid="menu-view"
    >
      {/* 1. Account & Profile Hero Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              backgroundColor: '#16C2FF',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '22px',
            }}
          >
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
              {user?.fullName || (isBn ? 'ব্যবহারকারী' : 'User')}
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#64748B' }}>
              {user?.email} {user?.phone ? `• ${user.phone}` : ''}
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#F8FAFC',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
              {isBn ? 'সক্রিয় ব্যবসা' : 'Active Business'}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
              {activeBusiness?.name || (isBn ? 'কোন ব্যবসা নির্বাচিত নেই' : 'No active business')}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
              {activeBusiness?.businessType || 'Retail'} • BDT (৳) • {activeMembership?.role || 'OWNER'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={onSwitchBusiness}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #16C2FF',
                color: '#0284C7',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
              }}
            >
              ⇄ {t.switchBusiness}
            </button>
            <button
              type="button"
              onClick={onAddBusiness}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: '#16C2FF',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
              }}
            >
              + {t.addBusiness}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Premium Section */}
      <div>
        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', paddingLeft: '4px' }}>
          {t.menuSectionPremium}
        </div>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#FEF3C7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
              }}
            >
              👑
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.95rem' }}>
                  {isBn ? 'বর্তমান প্যাকেজ' : 'Current Plan'}
                </span>
                <span
                  style={{
                    backgroundColor: '#DCFCE7',
                    color: '#16A34A',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                  }}
                >
                  {t.menuPremiumPlanBadge}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                {isBn ? 'আনলিমিটেড খাতা ও ক্লাউড সিঙ্ক সক্রিয়' : 'Unlimited khata & cloud sync active'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowProModal(true)}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              backgroundColor: '#FEF3C7',
              border: '1px solid #FDE68A',
              color: '#B45309',
              fontWeight: 700,
              fontSize: '0.8125rem',
              cursor: 'pointer',
            }}
          >
            {t.menuPremiumUpgrade}
          </button>
        </div>
      </div>

      {/* 3. Accounts & Ledger Section */}
      <div>
        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', paddingLeft: '4px' }}>
          {t.menuSectionAccounts}
        </div>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div
            onClick={() =>
              setActiveModal({
                title: t.menuChartOfAccounts,
                badge: 'Double-Entry Core Engine',
                content: isBn
                  ? 'techyTally সম্পূর্ণ ডাবল-এন্ট্রি অ্যাকাউন্টিং ইঞ্জিন দ্বারা পরিচালিত। প্রতিটি বাকি, পেমেন্ট এবং ব্যয় স্বয়ংক্রিয়ভাবে চার্ট অব অ্যাকাউন্টসে নির্ভুলভাবে ডেবিট ও ক্রেডিট হয়।'
                  : 'techyTally runs on an authoritative double-entry general ledger. All transactions post balancing journal entries across standard account charts.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>📑</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuChartOfAccounts}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'সম্পদ, দায়, মালিকানা স্বত্ব, আয় ও ব্যয়' : 'Assets, Liabilities, Equity, Revenue, Expense'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={() =>
              setActiveModal({
                title: t.menuTransactionHistory,
                badge: 'Audit Trail Verified',
                content: isBn
                  ? 'সকল আর্থিক এন্ট্রি অপরিবর্তনীয় এবং যেকোনো সংশোধনে বিপরীত জাবেদা দাখিলা (reversal journal) সংরক্ষণ করা হয়।'
                  : 'Every transaction has an immutable audit log. Corrections require explicit compensating reversal entries.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>📜</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuTransactionHistory}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'সকল লেনদেনের নিরীক্ষিত অডিট ট্রেইল' : 'Complete immutable journal ledger audit trail'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={() =>
              setActiveModal({
                title: t.menuLimitsCharges,
                content: isBn
                  ? 'ডিজিটাল খাতা ও ক্যাশবক্সের জন্য কোনো লেনদেন ফি বা গোপন চার্জ নেই। লেনদেন সীমাহীন।'
                  : 'No platform transaction fees or hidden ledger charges for standard digital khata operations.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>⚡</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuLimitsCharges}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'দৈনিক লেনদেন নীতি ও চার্জ বিবরণী' : 'Policy limits and zero hidden platform charges'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>
        </div>
      </div>

      {/* 4. Business Accounting Section */}
      <div>
        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', paddingLeft: '4px' }}>
          {t.menuSectionBusinessAccounting}
        </div>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div
            onClick={() =>
              setActiveModal({
                title: t.menuExpenseTracking,
                badge: isBn ? 'ক্যাশবক্সে উপলব্ধ' : 'Available in Cashbox',
                content: isBn
                  ? 'দৈনিক খরচের হিসাব ক্যাশবাক্স মডিউলের মাধ্যমে ক্যাশ ও ব্যাংক থেকে সমন্বয় করতে পারবেন।'
                  : 'Record and categorize daily expenses directly against petty cash and bank reserves.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>📉</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuExpenseTracking}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'দোকানের ভাড়া, বিদ্যুৎ ও বিবিধ খরচ' : 'Shop rent, electricity, utilities & petty expenses'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={onNavigateToKhata}
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>📖</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuDueTracking}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'কাস্টমার ও সাপ্লায়ারের বকেয়া লেজার' : 'Customer receivables and supplier payables'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={onNavigateToCashbox}
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>💵</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuCashAccounting}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'দৈনিক ক্যাশ বিক্রি ও নগদ ড্রয়ার ব্যালেন্স' : 'Daily cash flow and register reconciliation'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={() => {
              if (onNavigateToReports) {
                onNavigateToReports();
              } else {
                setActiveModal({
                  title: t.menuOwnerReports,
                  badge: 'ACID Verified Reports',
                  content: isBn
                    ? 'মালিকের রিপোর্ট সর্বদা রিয়েল-টাইম ডাবল-এন্ট্রি ট্রায়াল ব্যালেন্স থেকে তৈরি হয়। ডেবিট ও ক্রেডিটের সমতা ১০০% সুরক্ষিত।'
                    : 'Owner reports are derived directly from the real-time balanced double-entry trial balance.',
                });
              }
            }}
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>📊</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuOwnerReports}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'ট্রায়াল ব্যালেন্স, লাভ-ক্ষতি ও সারসংক্ষেপ' : 'Trial balance, profit & loss, financial overview'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>
        </div>
      </div>

      {/* 5. Tools & Settings Section */}
      <div>
        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', paddingLeft: '4px' }}>
          {t.menuSectionTools}
        </div>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>🌐</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuAppSettings}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'ভাষা: বাংলা • মুদ্রা: BDT (৳)' : 'Language: English • Currency: BDT (৳)'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLanguage(isBn ? 'en' : 'bn')}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                backgroundColor: '#F1F5F9',
                border: '1px solid #E2E8F0',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isBn ? 'English' : 'বাংলা'}
            </button>
          </div>

          <div
            onClick={() =>
              setActiveModal({
                title: t.menuCloudBackup,
                badge: 'Real-time Sync Active',
                content: isBn
                  ? 'আপনার সকল ডিজিটাল হিসাব সুরক্ষিত ক্লাউড ডাটাবেজে এনক্রিপ্ট করে ব্যাকআপ রাখা হচ্ছে।'
                  : 'All financial data is persistently saved with real-time replication and encryption.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>☁️</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuCloudBackup}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'রিয়েল-টাইমে ক্লাউডে ব্যাকআপ সংরক্ষিত' : 'Real-time multi-region cloud sync active'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={() =>
              setActiveModal({
                title: t.menuMessagingSettings,
                content: isBn
                  ? 'কাস্টমারদের কাছে লেনদেনের পর স্বয়ংক্রিয় এসএমএস এবং বাকি পরিশোধের নোটিফিকেশন সেটিংস।'
                  : 'Configure automated SMS templates for receipts, due reminders, and balance statements.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>💬</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuMessagingSettings}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'বাকি তাগাদা ও লেনদেন এসএমএস' : 'Due reminders and customer notification alerts'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={() =>
              setActiveModal({
                title: t.menuReferral,
                content: isBn
                  ? 'অন্যান্য দোকানদার ও ব্যবসায়ীদের techyTally রেফার করে প্রো সাবস্ক্রিপশনে বিশেষ ডিসকাউন্ট পান।'
                  : 'Invite friends and retail merchants to earn bonus months on techyTally Pro.',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>🎁</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuReferral}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  {isBn ? 'অন্য ব্যবসায়ীদের আমন্ত্রণ জানান' : 'Invite fellow business owners to techyTally'}
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>

          <div
            onClick={() =>
              setActiveModal({
                title: t.menuHelpSupport,
                content: isBn
                  ? 'যে কোনো প্রয়োজনে আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন:\n\nকোম্পানি: Techy Fellow Limited\nইমেইল: support@techytally.com\nওয়েবসাইট: techytally.com\nহটলাইন: ০৯৬XXXXXXXX (সকাল ৯টা - রাত ৯টা)'
                  : 'Get in touch with customer support:\n\nTechy Fellow Limited\nEmail: support@techytally.com\nWebsite: techytally.com\nOperating Hours: 9:00 AM - 9:00 PM',
              })
            }
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>📞</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {t.menuHelpSupport}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  Techy Fellow Limited • support@techytally.com
                </div>
              </div>
            </div>
            <span style={{ color: '#94A3B8' }}>›</span>
          </div>
        </div>
      </div>

      {/* 6. Session Management Section */}
      <div>
        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', paddingLeft: '4px' }}>
          {t.menuSectionSession}
        </div>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <button
            type="button"
            onClick={onLogout}
            style={{
              padding: '12px',
              backgroundColor: '#FEF2F2',
              color: '#DC2626',
              border: '1px solid #FECACA',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <span>🚪</span>
            <span>{t.logout}</span>
          </button>

          <button
            type="button"
            onClick={onLogoutAll}
            style={{
              padding: '10px',
              backgroundColor: 'transparent',
              color: '#64748B',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.8125rem',
              cursor: 'pointer',
            }}
          >
            {t.logoutAll}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', padding: '16px 0 32px 0', color: '#94A3B8', fontSize: '0.75rem', lineHeight: 1.6 }}>
        techyTally v0.1.0 • Simple Accounting. Smarter Business.<br />
        Techy Fellow Limited
      </div>

      {/* Info Dialog */}
      {activeModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
          onClick={() => setActiveModal(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '480px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                  {activeModal.title}
                </h3>
                {activeModal.badge && (
                  <span
                    style={{
                      display: 'inline-block',
                      marginTop: '4px',
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      backgroundColor: '#EFF6FF',
                      color: '#1D4ED8',
                      padding: '2px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    {activeModal.badge}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '18px',
                  cursor: 'pointer',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-line', margin: '14px 0 20px 0' }}>
              {activeModal.content}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  backgroundColor: '#16C2FF',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isBn ? 'বুঝেছি' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pro Upgrade Modal */}
      {showProModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
          onClick={() => setShowProModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '28px' }}>👑</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                    {isBn ? 'techyTally প্রো সাবস্ক্রিপশন' : 'techyTally Pro Subscription'}
                  </h3>
                  <span style={{ fontSize: '0.8125rem', color: '#64748B' }}>
                    {isBn ? 'ব্যবসার দ্রুত বৃদ্ধির স্মার্ট সমাধান' : 'Smart tools to scale your business'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '18px',
                  cursor: 'pointer',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '20px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155' }}>
                <span style={{ color: '#059669', fontWeight: 800 }}>✓</span>
                <span>{isBn ? 'আনলিমিটেড একাধিক ব্রাঞ্চ ও কর্মচারী এক্সেস' : 'Unlimited branch & staff permissions'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155' }}>
                <span style={{ color: '#059669', fontWeight: 800 }}>✓</span>
                <span>{isBn ? 'কাস্টম ব্র্যান্ডের এসএমএস ও থার্মাল চালান প্রিন্টিং' : 'Custom branded SMS & thermal invoice printing'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155' }}>
                <span style={{ color: '#059669', fontWeight: 800 }}>✓</span>
                <span>{isBn ? 'বিস্তারিত লাভ-ক্ষতি ও ব্যালেন্স শিট এক্সপোর্ট' : 'Advanced P&L & Balance Sheet PDF/Excel export'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155' }}>
                <span style={{ color: '#059669', fontWeight: 800 }}>✓</span>
                <span>{isBn ? 'ডেডিকেটেড ২৪/৭ অ্যাকাউন্ট ম্যানেজার সাপোর্ট' : 'Dedicated 24/7 priority account manager'}</span>
              </div>
            </div>

            {proSuccess ? (
              <div
                style={{
                  padding: '12px',
                  backgroundColor: '#DCFCE7',
                  border: '1px solid #BBF7D0',
                  borderRadius: '8px',
                  color: '#16A34A',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  textAlign: 'center',
                }}
              >
                ✓ {isBn ? 'আপগ্রেড রিকোয়েস্ট গৃহীত হয়েছে। শীঘ্রই যোগাযোগ করা হবে।' : 'Upgrade request received. We will contact you soon.'}
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowProModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#F1F5F9',
                    color: '#334155',
                    border: '1px solid #E2E8F0',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProSuccess(true);
                    setTimeout(() => setShowProModal(false), 1200);
                  }}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '8px',
                    backgroundColor: '#16C2FF',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.menuPremiumUpgrade}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
