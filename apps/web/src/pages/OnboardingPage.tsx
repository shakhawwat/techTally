import React, { useState } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface OnboardingPageProps {
  onComplete: () => void;
  onCancel?: () => void;
}

const BUSINESS_TYPES = [
  { key: 'RETAIL', icon: '🛍️', labelBn: 'খুচরা ব্যবসা (Retail)', labelEn: 'Retail Store' },
  { key: 'WHOLESALE', icon: '📦', labelBn: 'পাইকারি ব্যবসা (Wholesale)', labelEn: 'Wholesale Trade' },
  { key: 'SERVICE', icon: '🛠️', labelBn: 'সেবামূলক প্রতিষ্ঠান (Service)', labelEn: 'Service Business' },
  { key: 'PHARMACY', icon: '💊', labelBn: 'ফার্মেসি (Pharmacy)', labelEn: 'Pharmacy / Healthcare' },
  { key: 'GROCERY', icon: '🛒', labelBn: 'মুদি দোকান (Grocery)', labelEn: 'Grocery / Superstore' },
  { key: 'OTHER', icon: '🏢', labelBn: 'অন্যান্য ব্যবসা (Other)', labelEn: 'Other Business' },
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onComplete, onCancel }) => {
  const { createBusiness } = useBusiness();
  const { t, language } = useLanguage();

  const [currentStage, setCurrentStage] = useState(1);
  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState('RETAIL');
  const [category, setCategory] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleNext = () => {
    setError(null);
    if (currentStage === 2 && !name.trim()) {
      setError(t.valBizNameRequired);
      return;
    }
    if (currentStage === 3 && !businessType) {
      setError(t.valBizTypeRequired);
      return;
    }
    setCurrentStage((prev) => Math.min(prev + 1, 6));
  };

  const handleBack = () => {
    setError(null);
    if (currentStage === 1 && onCancel) {
      onCancel();
    } else {
      setCurrentStage((prev) => Math.max(prev - 1, 1));
    }
  };

  const handleCreate = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await createBusiness({
        name: name.trim(),
        businessType,
        category: category.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        preferredLanguage: 'bn',
      });

      if (res.success) {
        onComplete();
      } else {
        setError(res.error || 'Failed to initialize business');
      }
    } finally {
      setIsLoading(false);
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
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#16C2FF',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '18px',
            }}
          >
            tT
          </div>
          <div>
            <span style={{ fontWeight: 800, fontSize: '18px', color: '#0F172A' }}>techyTally</span>
            <span style={{ marginLeft: '8px', fontSize: '12px', color: '#64748B' }}>
              • {t.onboardingTitle}
            </span>
          </div>
        </div>

        <LanguageSwitcher />
      </header>

      {/* Main Container */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '540px',
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '36px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
            border: '1px solid #E2E8F0',
          }}
        >
          {/* Progress Bar */}
          <div style={{ marginBottom: '28px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#64748B',
                marginBottom: '8px',
              }}
            >
              <span>
                {language === 'bn' ? `ধাপ ${currentStage} / ৬` : `Step ${currentStage} of 6`}
              </span>
              <span>{Math.round((currentStage / 6) * 100)}%</span>
            </div>
            <div
              style={{
                height: '6px',
                backgroundColor: '#E2E8F0',
                borderRadius: '3px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${(currentStage / 6) * 100}%`,
                  backgroundColor: '#16C2FF',
                  borderRadius: '3px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          {error && (
            <div
              style={{
                padding: '12px 14px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: '10px',
                color: '#DC2626',
                fontSize: '0.875rem',
                marginBottom: '20px',
              }}
            >
              {error}
            </div>
          )}

          {/* STAGE 1: Welcome Intro */}
          {currentStage === 1 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚀</div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
                {t.stage1Title}
              </h2>
              <p style={{ fontSize: '0.95rem', color: '#64748B', lineHeight: 1.5, marginBottom: '28px' }}>
                {t.stage1Desc}
              </p>
              <button
                type="button"
                onClick={handleNext}
                style={{
                  width: '100%',
                  padding: '14px',
                  backgroundColor: '#16C2FF',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '1rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(22, 194, 255, 0.25)',
                }}
              >
                {t.startSetup}
              </button>
            </div>
          )}

          {/* STAGE 2: Business Name */}
          {currentStage === 2 && (
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                {t.stage2Title}
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '20px' }}>
                {t.stage2Desc}
              </p>
              <div style={{ marginBottom: '24px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    marginBottom: '6px',
                  }}
                >
                  {t.bizNameLabel} *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.bizNamePlaceholder}
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
          )}

          {/* STAGE 3: Business Type & Category */}
          {currentStage === 3 && (
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                {t.stage3Title}
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '16px' }}>
                {t.stage3Desc}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                {BUSINESS_TYPES.map((bt) => {
                  const isSelected = businessType === bt.key;
                  return (
                    <button
                      key={bt.key}
                      type="button"
                      onClick={() => setBusinessType(bt.key)}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '12px',
                        border: isSelected ? '2px solid #16C2FF' : '1px solid #CBD5E1',
                        backgroundColor: isSelected ? 'rgba(22, 194, 255, 0.08)' : '#F8FAFC',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ fontSize: '1.25rem' }}>{bt.icon}</span>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0F172A' }}>
                        {language === 'bn' ? bt.labelBn : bt.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    marginBottom: '6px',
                  }}
                >
                  {t.bizCategoryLabel}
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder={t.bizCategoryPlaceholder}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.95rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
          )}

          {/* STAGE 4: Contact / Phone */}
          {currentStage === 4 && (
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                {t.stage4Title}
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '20px' }}>
                {t.stage4Desc}
              </p>

              <div style={{ marginBottom: '24px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    marginBottom: '6px',
                  }}
                >
                  {t.bizPhoneLabel} (ঐচ্ছিক / Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
          )}

          {/* STAGE 5: Address & Defaults */}
          {currentStage === 5 && (
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                {t.stage5Title}
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '20px' }}>
                {t.stage5Desc}
              </p>

              <div style={{ marginBottom: '18px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    marginBottom: '6px',
                  }}
                >
                  {t.bizAddressLabel}
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.bizAddressPlaceholder}
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.95rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div
                style={{
                  padding: '14px',
                  backgroundColor: '#F8FAFC',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.85rem',
                  color: '#64748B',
                }}
              >
                <div>💰 {language === 'bn' ? 'মুদ্রা: BDT (বাংলাদেশি টাকা ৳)' : 'Currency: BDT (Bangladeshi Taka ৳)'}</div>
                <div style={{ marginTop: '4px' }}>
                  🕒 {language === 'bn' ? 'টাইমজোন: Asia/Dhaka (GMT+6)' : 'Timezone: Asia/Dhaka (GMT+6)'}
                </div>
              </div>
            </div>
          )}

          {/* STAGE 6: Review & Submit */}
          {currentStage === 6 && (
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                {t.stage6Title}
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '20px' }}>
                {t.stage6Desc}
              </p>

              <div
                style={{
                  backgroundColor: '#F8FAFC',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                  padding: '16px',
                  marginBottom: '24px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #EDF2F7' }}>
                  <span style={{ color: '#64748B', fontSize: '0.875rem' }}>{t.bizNameLabel}:</span>
                  <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.875rem' }}>{name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #EDF2F7' }}>
                  <span style={{ color: '#64748B', fontSize: '0.875rem' }}>{t.bizTypeLabel}:</span>
                  <span style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.875rem' }}>{businessType}</span>
                </div>
                {category && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #EDF2F7' }}>
                    <span style={{ color: '#64748B', fontSize: '0.875rem' }}>{t.bizCategoryLabel}:</span>
                    <span style={{ color: '#0F172A', fontSize: '0.875rem' }}>{category}</span>
                  </div>
                )}
                {phone && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #EDF2F7' }}>
                    <span style={{ color: '#64748B', fontSize: '0.875rem' }}>{t.phone}:</span>
                    <span style={{ color: '#0F172A', fontSize: '0.875rem' }}>{phone}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                  <span style={{ color: '#64748B', fontSize: '0.875rem' }}>Currency:</span>
                  <span style={{ fontWeight: 600, color: '#16C2FF', fontSize: '0.875rem' }}>BDT (৳)</span>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Controls (Stages 2-6) */}
          {currentStage > 1 && (
            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button
                type="button"
                onClick={handleBack}
                style={{
                  flex: 1,
                  padding: '12px',
                  backgroundColor: '#F8FAFC',
                  color: '#64748B',
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                }}
              >
                {t.back}
              </button>

              {currentStage < 6 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  style={{
                    flex: 2,
                    padding: '12px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(22, 194, 255, 0.25)',
                  }}
                >
                  {t.next}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={isLoading}
                  style={{
                    flex: 2,
                    padding: '12px',
                    backgroundColor: '#16C2FF',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    opacity: isLoading ? 0.7 : 1,
                    boxShadow: '0 4px 12px rgba(22, 194, 255, 0.25)',
                  }}
                >
                  {isLoading ? t.loading : t.launchBusiness}
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
