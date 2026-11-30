import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface WelcomePageProps {
  onNavigateLogin: () => void;
  onNavigateRegister: () => void;
}

export const WelcomePage: React.FC<WelcomePageProps> = ({
  onNavigateLogin,
  onNavigateRegister,
}) => {
  const { t } = useLanguage();

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Header */}
      <header
        style={{
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '1200px',
          margin: '0 auto',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: '#16C2FF',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '20px',
              boxShadow: '0 4px 12px rgba(22, 194, 255, 0.25)',
            }}
          >
            tT
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '18px', color: '#0F172A', letterSpacing: '-0.3px' }}>
              techyTally
            </div>
            <div style={{ fontSize: '11px', color: '#64748B' }}>Techy Fellow Limited</div>
          </div>
        </div>

        <LanguageSwitcher />
      </header>

      {/* Hero Section */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '640px',
            width: '100%',
            textAlign: 'center',
          }}
        >
          {/* Logo Badge */}
          <div
            style={{
              width: '80px',
              height: '80px',
              margin: '0 auto 24px',
              borderRadius: '24px',
              backgroundColor: '#16C2FF',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '36px',
              boxShadow: '0 12px 28px rgba(22, 194, 255, 0.3)',
            }}
          >
            tT
          </div>

          <h1
            style={{
              fontSize: '2.5rem',
              fontWeight: 800,
              color: '#0F172A',
              letterSpacing: '-0.5px',
              marginBottom: '12px',
              lineHeight: 1.2,
            }}
          >
            {t.welcomeTitle}
          </h1>

          <p
            style={{
              fontSize: '1.125rem',
              color: '#64748B',
              marginBottom: '32px',
              lineHeight: 1.6,
            }}
          >
            {t.welcomeSubtitle}
          </p>

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              gap: '16px',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={onNavigateRegister}
              style={{
                backgroundColor: '#16C2FF',
                color: '#ffffff',
                padding: '14px 32px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '1rem',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(22, 194, 255, 0.3)',
                transition: 'all 0.2s ease',
              }}
            >
              {t.signUp}
            </button>

            <button
              onClick={onNavigateLogin}
              style={{
                backgroundColor: '#F8FAFC',
                color: '#0F172A',
                padding: '14px 32px',
                borderRadius: '12px',
                fontWeight: 600,
                fontSize: '1rem',
                border: '1px solid #E2E8F0',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {t.signIn}
            </button>
          </div>

          {/* Feature Highlights Banner */}
          <div
            style={{
              marginTop: '48px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                padding: '16px',
                backgroundColor: '#F8FAFC',
                borderRadius: '14px',
                border: '1px solid #E2E8F0',
              }}
            >
              <div style={{ fontSize: '1.25rem', marginBottom: '6px' }}>📖</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                ডিজিটাল খাতা
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                গ্রাহকদের দেনা-পাওনা নির্ভুল ট্র্যাকিং
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: '#F8FAFC',
                borderRadius: '14px',
                border: '1px solid #E2E8F0',
              }}
            >
              <div style={{ fontSize: '1.25rem', marginBottom: '6px' }}>💵</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                দৈনিক ক্যাশবাক্স
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                প্রতিদিনের নগদ বিক্রয় ও খরচের হিসাব
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: '#F8FAFC',
                borderRadius: '14px',
                border: '1px solid #E2E8F0',
              }}
            >
              <div style={{ fontSize: '1.25rem', marginBottom: '6px' }}>🔒</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                নিরাপদ ও নির্ভরযোগ্য
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                মাল্টি-টেন্যান্ট ক্লাউড নিরাপত্তা
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        style={{
          padding: '24px',
          textAlign: 'center',
          fontSize: '0.8rem',
          color: '#94A3B8',
          borderTop: '1px solid #F1F5F9',
        }}
      >
        © {new Date().getFullYear()} Techy Fellow Limited. techyTally — Simple Accounting. Smarter Business.
      </footer>
    </div>
  );
};
