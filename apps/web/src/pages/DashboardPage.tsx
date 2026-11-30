import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useBusiness, Business } from '../context/BusinessContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { KhataOverviewView } from '../features/khata/components/KhataOverviewView';
import { PaymentsWalletView } from '../features/payments/components/PaymentsWalletView';
import { MenuView } from '../features/menu/components/MenuView';
import { CashboxDashboard } from '../features/cashbox/components/CashboxDashboard';
import { InventoryDashboard } from '../features/inventory/components/InventoryDashboard';
import { SalesDashboard } from '../features/sales/components/SalesDashboard';
import { PurchaseDashboard } from '../features/purchases/components/PurchaseDashboard';
import { PosDashboard } from '../features/pos/components/PosDashboard';
import { ReportsDashboard } from '../features/reports/components/ReportsDashboard';

interface DashboardPageProps {
  onOpenOnboarding: () => void;
}

type TabType = 'khata' | 'cashbox' | 'inventory' | 'sales' | 'purchases' | 'pos' | 'reports' | 'scan' | 'payments' | 'more';

export const DashboardPage: React.FC<DashboardPageProps> = ({ onOpenOnboarding }) => {
  const { user, logout, logoutAll } = useAuth();
  const { businesses, activeBusiness, activeMembership, switchBusiness } = useBusiness();
  const { t, language } = useLanguage();

  const [activeTab, setActiveTab] = useState<TabType>('khata');
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState<'single' | 'all' | null>(null);

  const handleLogout = async (all: boolean) => {
    if (all) {
      await logoutAll();
    } else {
      await logout();
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Universal Top Header */}
      <header
        style={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #E2E8F0',
          padding: '0 24px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: '#16C2FF',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '17px',
              }}
            >
              tT
            </div>
            <span style={{ fontWeight: 800, fontSize: '18px', color: '#0F172A' }}>techyTally</span>
          </div>

          {/* Active Business Dropdown Trigger */}
          <button
            type="button"
            onClick={() => setShowBusinessModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '6px 14px',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '6px',
                backgroundColor: 'rgba(22, 194, 255, 0.15)',
                color: '#16C2FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '13px',
              }}
            >
              {activeBusiness?.name?.charAt(0)?.toUpperCase() || 'B'}
            </div>
            <div style={{ textAlign: 'left' }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  color: '#0F172A',
                  maxWidth: '180px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {activeBusiness?.name || (language === 'bn' ? 'ব্যবসা নির্বাচন করুন' : 'Select Business')}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                {activeMembership?.role || 'OWNER'} • {activeBusiness?.businessType || 'Retail'}
              </div>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>▼</span>
          </button>
        </div>

        {/* Right Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <LanguageSwitcher />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '6px 12px',
              backgroundColor: '#F8FAFC',
              borderRadius: '20px',
              border: '1px solid #E2E8F0',
            }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: '#16C2FF',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '12px',
              }}
            >
              {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0F172A' }}>
              {user?.fullName || 'User'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Layout: Sidebar Navigation + Content Area */}
      <div style={{ display: 'flex', flex: 1 }}>
        {/* Left Sidebar */}
        <aside
          style={{
            width: '220px',
            backgroundColor: '#ffffff',
            borderRight: '1px solid #E2E8F0',
            padding: '20px 12px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button
              onClick={() => setActiveTab('khata')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'khata' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'khata' ? '#16C2FF' : '#475569',
              }}
            >
              <span>📖</span>
              <span>{t.tabKhata}</span>
            </button>

            <button
              onClick={() => setActiveTab('cashbox')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'cashbox' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'cashbox' ? '#16C2FF' : '#475569',
              }}
            >
              <span>💵</span>
              <span>{t.tabCashbox}</span>
            </button>

            <button
              onClick={() => setActiveTab('inventory')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'inventory' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'inventory' ? '#16C2FF' : '#475569',
              }}
            >
              <span>📦</span>
              <span>{t.tabInventory || 'স্টক হিসাব'}</span>
            </button>

            <button
              onClick={() => setActiveTab('sales')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'sales' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'sales' ? '#16C2FF' : '#475569',
              }}
            >
              <span>🏷️</span>
              <span>{t.tabSales || 'বিক্রি ও ইনভয়েস'}</span>
            </button>

            <button
              onClick={() => setActiveTab('purchases')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'purchases' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'purchases' ? '#16C2FF' : '#475569',
              }}
            >
              <span>🛒</span>
              <span>{t.tabPurchases || 'ক্রয় ও বিল'}</span>
            </button>

            <button
              onClick={() => setActiveTab('pos')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'pos' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'pos' ? '#16C2FF' : '#475569',
              }}
            >
              <span>⚡</span>
              <span>{language === 'bn' ? 'পয়েন্ট অব সেল (POS)' : 'Point of Sale (POS)'}</span>
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'reports' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'reports' ? '#16C2FF' : '#475569',
              }}
            >
              <span>📊</span>
              <span>{t.tabReports || (language === 'bn' ? 'রিপোর্ট ও বিশ্লেষণ' : 'Reports & Analytics')}</span>
            </button>

            <button
              onClick={() => setActiveTab('scan')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'scan' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'scan' ? '#16C2FF' : '#475569',
              }}
            >
              <span>🔍</span>
              <span>{t.tabScan}</span>
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'payments' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'payments' ? '#16C2FF' : '#475569',
              }}
            >
              <span>💳</span>
              <span>{t.tabPayments}</span>
            </button>

            <button
              onClick={() => setActiveTab('more')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: activeTab === 'more' ? 'rgba(22, 194, 255, 0.1)' : 'transparent',
                color: activeTab === 'more' ? '#16C2FF' : '#475569',
              }}
            >
              <span>⚙️</span>
              <span>{t.tabMore}</span>
            </button>
          </nav>

          {/* Quick Actions in Sidebar */}
          <div>
            <button
              onClick={() => setShowLogoutModal('single')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '10px 12px',
                color: '#DC2626',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: 'none',
                background: 'none',
              }}
            >
              <span>🚪</span>
              <span>{t.logout}</span>
            </button>
          </div>
        </aside>

        {/* Content Pane */}
        <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
          <ErrorBoundary>
            {activeTab === 'khata' && (
              activeBusiness ? (
                <KhataOverviewView
                  key={activeBusiness.id}
                  businessId={activeBusiness.id}
                  lang={language}
                  onSwitchBusiness={() => setShowBusinessModal(true)}
                  onOpenCashbox={() => setActiveTab('cashbox')}
                  onOpenInventory={() => setActiveTab('inventory')}
                />
              ) : (
                <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                  <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                  <button
                    onClick={onOpenOnboarding}
                    style={{
                      marginTop: '16px',
                      padding: '10px 20px',
                      backgroundColor: '#16C2FF',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t.addBusiness}
                  </button>
                </div>
              )
            )}
          </ErrorBoundary>

          {activeTab === 'cashbox' && (
            activeBusiness ? (
              <CashboxDashboard
                businessId={activeBusiness.id}
                isBengali={language === 'bn'}
              />
            ) : (
              <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  style={{
                    marginTop: '16px',
                    padding: '10px 20px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.addBusiness}
                </button>
              </div>
            )
          )}

          {activeTab === 'inventory' && (
            activeBusiness ? (
              <InventoryDashboard
                businessId={activeBusiness.id}
                isBengali={language === 'bn'}
              />
            ) : (
              <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  style={{
                    marginTop: '16px',
                    padding: '10px 20px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.addBusiness}
                </button>
              </div>
            )
          )}

          {activeTab === 'sales' && (
            activeBusiness ? (
              <SalesDashboard
                businessId={activeBusiness.id}
                businessName={activeBusiness.name}
                isBengali={language === 'bn'}
              />
            ) : (
              <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  style={{
                    marginTop: '16px',
                    padding: '10px 20px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.addBusiness}
                </button>
              </div>
            )
          )}

          {activeTab === 'purchases' && (
            activeBusiness ? (
              <PurchaseDashboard
                businessId={activeBusiness.id}
                businessName={activeBusiness.name}
                isBengali={language === 'bn'}
              />
            ) : (
              <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  style={{
                    marginTop: '16px',
                    padding: '10px 20px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.addBusiness}
                </button>
              </div>
            )
          )}

          {activeTab === 'pos' && (
            activeBusiness ? (
              <PosDashboard
                businessId={activeBusiness.id}
                businessName={activeBusiness.name}
                isBengali={language === 'bn'}
              />
            ) : (
              <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  style={{
                    marginTop: '16px',
                    padding: '10px 20px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.addBusiness}
                </button>
              </div>
            )
          )}

          {activeTab === 'reports' && (
            activeBusiness ? (
              <ReportsDashboard
                businessId={activeBusiness.id}
                isBengali={language === 'bn'}
              />
            ) : (
              <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#64748B' }}>{t.noBusinesses}</p>
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  style={{
                    marginTop: '16px',
                    padding: '10px 20px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.addBusiness}
                </button>
              </div>
            )
          )}

          {activeTab === 'scan' && (
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '32px',
                  border: '1px solid #E2E8F0',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
                  {t.scanTitle}
                </h2>
                <p style={{ color: '#64748B', fontSize: '1rem', lineHeight: 1.6 }}>{t.scanDesc}</p>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <PaymentsWalletView business={activeBusiness} lang={language} />
          )}

          {activeTab === 'more' && (
            <MenuView
              onSwitchBusiness={() => setShowBusinessModal(true)}
              onAddBusiness={onOpenOnboarding}
              onNavigateToKhata={() => setActiveTab('khata')}
              onNavigateToCashbox={() => setActiveTab('cashbox')}
              onNavigateToReports={() => setActiveTab('reports')}
              onLogout={() => setShowLogoutModal('single')}
              onLogoutAll={() => setShowLogoutModal('all')}
            />
          )}
        </main>
      </div>

      {/* Business Switcher Modal */}
      {showBusinessModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A' }}>
                {t.switchBusiness}
              </h3>
              <button
                type="button"
                onClick={() => setShowBusinessModal(false)}
                style={{ fontSize: '1.25rem', border: 'none', background: 'none', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {businesses.map((b: Business) => {
                const isSelected = activeBusiness?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      switchBusiness(b);
                      setShowBusinessModal(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: isSelected ? '2px solid #16C2FF' : '1px solid #E2E8F0',
                      backgroundColor: isSelected ? 'rgba(22, 194, 255, 0.08)' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A' }}>
                        {b.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                        {b.businessType} • {b.currency}
                      </div>
                    </div>
                    {isSelected && <span style={{ color: '#16C2FF', fontWeight: 800 }}>✓</span>}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowBusinessModal(false);
                onOpenOnboarding();
              }}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '10px',
                border: '1px dashed #16C2FF',
                backgroundColor: 'rgba(22, 194, 255, 0.05)',
                color: '#16C2FF',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
              }}
            >
              {t.addBusiness}
            </button>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div
            style={{
              maxWidth: '400px',
              width: '100%',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '36px', marginBottom: '12px' }}>🚪</div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
              {showLogoutModal === 'all' ? t.logoutAll : t.logout}
            </h3>
            <p style={{ color: '#64748B', fontSize: '0.9rem', marginBottom: '24px' }}>
              {showLogoutModal === 'all' ? t.logoutAllConfirm : t.logoutConfirm}
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setShowLogoutModal(null)}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  borderRadius: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const all = showLogoutModal === 'all';
                  setShowLogoutModal(null);
                  await handleLogout(all);
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: '#DC2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
