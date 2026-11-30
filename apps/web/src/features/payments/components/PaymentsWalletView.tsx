import React, { useState } from 'react';
import { translations, Language } from '../../../core/i18n';
import { Business } from '../../../context/BusinessContext';

interface PaymentsWalletViewProps {
  business: Business | null;
  lang: Language;
}

export const PaymentsWalletView: React.FC<PaymentsWalletViewProps> = ({
  business,
  lang,
}) => {
  const t = translations[lang];
  const isBn = lang === 'bn';

  const [selectedService, setSelectedService] = useState<{
    title: string;
    icon: string;
    description: string;
  } | null>(null);

  const services = [
    {
      id: 'add_money',
      title: t.walletServiceAddMoney,
      icon: '💳',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      description: isBn
        ? 'ব্যাংক কার্ড বা এমএফএস (বিকাশ, নগদ) থেকে ওয়ালেটে ফান্ড যুক্ত করার সেবা।'
        : 'Top up business payment wallet via debit card, credit card, or MFS gateway.',
    },
    {
      id: 'send_money',
      title: t.walletServiceSendMoney,
      icon: '📤',
      color: '#059669',
      bgColor: '#D1FAE5',
      description: isBn
        ? 'যেকোনো ব্যক্তিগত বিকাশ বা নগদ অ্যাকাউন্টে তাৎক্ষণিক ফান্ড পাঠানোর সুবিধা।'
        : 'Send funds instantly to any registered mobile financial wallet or contact.',
    },
    {
      id: 'bank_transfer',
      title: t.walletServiceBankTransfer,
      icon: '🏦',
      color: '#2563EB',
      bgColor: '#DBEAFE',
      description: isBn
        ? 'BEFTN / NPSB / RTGS এর মাধ্যমে যেকোনো তফসিলি ব্যাংক অ্যাকাউন্টে তহবিল স্থানান্তর।'
        : 'Transfer balances to verified scheduled bank accounts via NPSB / BEFTN.',
    },
    {
      id: 'wallet_transfer',
      title: t.walletServiceWalletTransfer,
      icon: '🔄',
      color: '#7C3AED',
      bgColor: '#EDE9FE',
      description: isBn
        ? 'techyTally এক মার্চেন্ট থেকে অন্য মার্চেন্টে সরাসরি ওয়ালেট ব্যালেন্স স্থানান্তর।'
        : 'Peer-to-merchant zero-fee wallet balance transfers across techyTally businesses.',
    },
    {
      id: 'mobile_recharge',
      title: t.walletServiceMobileRecharge,
      icon: '📱',
      color: '#D97706',
      bgColor: '#FEF3C7',
      description: isBn
        ? 'গ্রামীণফোন, রবি, এয়ারটেল, বাংলালিংক ও টেলিটক প্রিপেইড/পোস্টপেইড রিচার্জ।'
        : 'Instant airtime reload and data package top-up for all mobile operators.',
    },
    {
      id: 'merchant_payment',
      title: t.walletServiceMerchantPayment,
      icon: '🏬',
      color: '#EA580C',
      bgColor: '#FFEDD5',
      description: isBn
        ? 'সাপ্লায়ার বা হোলসেল মার্চেন্টদের মার্চেন্ট কিউআর বা একাউন্টে ডিজিটাল পরিশোধ।'
        : 'Pay wholesale suppliers or distributor merchants directly from payment balance.',
    },
    {
      id: 'qr_code',
      title: t.walletServiceQrCode,
      icon: '🏁',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      description: isBn
        ? 'বাংলা কিউআর (Bangla QR) এর মাধ্যমে যেকোনো পেমেন্ট অ্যাপ থেকে সরাসরি কালেকশন।'
        : 'Bangla QR interoperable standard for receiving customer payments directly.',
    },
    {
      id: 'bill_payment',
      title: t.walletServiceBillPayment,
      icon: '🧾',
      color: '#DC2626',
      bgColor: '#FEE2E2',
      description: isBn
        ? 'বিদ্যুৎ (ডেসকো, নেসকো, আরইবি), পানি, গ্যাস ও ইন্টারনেট বিল পরিশোধের সেবা।'
        : 'Pay utility bills including electricity, water, gas, and broadband services.',
    },
  ];

  return (
    <div
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
      data-testid="payments-wallet-view"
    >
      {/* 1. Hero Wallet Balance Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
          borderRadius: '16px',
          padding: '28px',
          color: '#FFFFFF',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.7)' }}>
              {t.walletBalance}
            </span>
            <span
              style={{
                backgroundColor: 'rgba(254, 243, 199, 0.2)',
                color: '#FBBF24',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                fontSize: '0.6875rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              {isBn ? 'ইন্টিগ্রেশন প্রয়োজন' : 'Integration Required'}
            </span>
          </div>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
            {isBn ? '৳ ০.০০' : '৳ 0.00'}
          </div>
          <div style={{ fontSize: '0.8125rem', color: 'rgba(255, 255, 255, 0.6)', marginTop: '4px' }}>
            {business ? `${business.name} • ${business.businessType}` : (isBn ? 'ব্যবসায়িক অ্যাকাউন্ট' : 'Business Account')}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={() =>
              setSelectedService({
                title: t.walletServiceAddMoney,
                icon: '💳',
                description: services[0].description,
              })
            }
            style={{
              padding: '10px 18px',
              backgroundColor: '#16C2FF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>+</span>
            <span>{t.walletServiceAddMoney}</span>
          </button>
        </div>
      </div>

      {/* 2. Architecture & Regulatory Boundary Alert Notice */}
      <div
        style={{
          backgroundColor: '#EFF6FF',
          border: '1px solid #BFDBFE',
          borderRadius: '12px',
          padding: '16px 20px',
          display: 'flex',
          gap: '14px',
          alignItems: 'flex-start',
        }}
      >
        <span style={{ fontSize: '20px' }}>ℹ️</span>
        <div>
          <div style={{ fontWeight: 700, color: '#1E3A8A', fontSize: '0.875rem', marginBottom: '4px' }}>
            {isBn ? 'আর্কিটেকচার ও নিয়ন্ত্রক সতর্কতা (Regulatory & Architectural Notice)' : 'Architecture & Regulatory Notice'}
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#1E40AF', lineHeight: 1.5 }}>
            {t.walletRegulatoryNotice}
          </div>
        </div>
      </div>

      {/* 3. 8 Wallet & Payment Services Grid */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            {isBn ? 'পেমেন্ট ও ওয়ালেট সার্ভিস' : 'Payment & Wallet Services'}
          </h2>
          <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
            {isBn ? '৮টি সেবা' : '8 Services'}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '14px',
          }}
        >
          {services.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedService(s)}
              data-testid={`service-${s.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '16px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = s.bgColor;
                e.currentTarget.style.borderColor = s.color;
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#F8FAFC';
                e.currentTarget.style.borderColor = '#E2E8F0';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: s.bgColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px',
                  flexShrink: 0,
                }}
              >
                {s.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0F172A' }}>
                  {s.title}
                </div>
                <div
                  style={{
                    fontSize: '0.6875rem',
                    color: '#64748B',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    marginTop: '2px',
                  }}
                >
                  {s.description}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Recent Transactions */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        }}
      >
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 16px 0' }}>
          {isBn ? 'সাম্প্রতিক ওয়ালেট লেনদেন' : 'Recent Wallet Transactions'}
        </h3>
        <div
          style={{
            padding: '40px 20px',
            backgroundColor: '#F8FAFC',
            borderRadius: '12px',
            border: '1px dashed #E2E8F0',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: '8px' }}>🧾</div>
          <div style={{ fontWeight: 700, color: '#475569', fontSize: '0.9rem' }}>
            {isBn ? 'কোনো লেনদেন রেকর্ড পাওয়া যায়নি' : 'No wallet transactions found'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '4px', maxWidth: '420px', margin: '4px auto 0' }}>
            {isBn
              ? 'অনুমোদিত বহিঃস্থ পেমেন্ট গেটওয়ে সংযুক্তির পর এখানে স্বয়ংক্রিয় হিস্ট্রি দেখতে পাবেন।'
              : 'Real-time ledger entries will appear here once external payment gateway integration is active.'}
          </div>
        </div>
      </div>

      {/* Service Info Modal */}
      {selectedService && (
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
          onClick={() => setSelectedService(null)}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '28px' }}>{selectedService.icon}</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                    {selectedService.title}
                  </h3>
                  <span
                    style={{
                      display: 'inline-block',
                      marginTop: '3px',
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      backgroundColor: '#FEF3C7',
                      color: '#B45309',
                      padding: '2px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    {t.walletIntegrationRequiredTitle}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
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

            <p style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.6, margin: '14px 0' }}>
              {selectedService.description}
            </p>

            <div
              style={{
                padding: '12px 14px',
                backgroundColor: '#F1F5F9',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                fontSize: '0.75rem',
                color: '#64748B',
                lineHeight: 1.5,
                marginBottom: '20px',
              }}
            >
              🛡️ {t.walletIntegrationRequiredDesc}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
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
                {isBn ? 'বুঝেছি' : 'Understood'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
