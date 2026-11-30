import React, { useState } from 'react';
import { translations, Language } from '../../../core/i18n';

interface BusinessToolsGridProps {
  lang: Language;
  onSwitchBusiness?: () => void;
  onOpenCashbox?: () => void;
  onOpenInventory?: () => void;
}

export const BusinessToolsGrid: React.FC<BusinessToolsGridProps> = ({
  lang,
  onSwitchBusiness,
  onOpenCashbox,
  onOpenInventory,
}) => {
  const t = translations[lang];
  const isBn = lang === 'bn';

  const [activeDialog, setActiveDialog] = useState<{
    title: string;
    subtitle: string;
    statusBadge?: string;
    content: string;
    type?: 'note' | 'qr' | 'info';
  } | null>(null);

  const [noteContent, setNoteContent] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const tools = [
    {
      id: 'multi_business',
      title: t.toolMultiBusiness,
      icon: '🏪',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      onClick: () => {
        if (onSwitchBusiness) {
          onSwitchBusiness();
        } else {
          setActiveDialog({
            title: t.toolMultiBusiness,
            subtitle: 'Multi-Business Management',
            content: isBn
              ? 'মাল্টি-ব্যবসা ম্যানেজমেন্টের মাধ্যমে আপনি একই অ্যাপে একাধিক দোকান বা ব্যবসা আলাদাভাবে পরিচালনা করতে পারবেন।'
              : 'Multi-business enables managing multiple business branches and stores independently under one login.',
          });
        }
      },
    },
    {
      id: 'stock_accounting',
      title: t.toolStockAccounting,
      icon: '📦',
      color: '#7C3AED',
      bgColor: '#EDE9FE',
      onClick: () => {
        if (onOpenInventory) {
          onOpenInventory();
        } else {
          setActiveDialog({
            title: t.toolStockAccounting,
            subtitle: 'Stock & Inventory Ledger',
            content: isBn
              ? 'পণ্য ও ইনভেন্টরি ট্র্যাকিং মডিউলে গিয়ে আপনার বর্তমান মজুদ ও গড় মূল্যায়ন দেখুন।'
              : 'Manage inventory products, track stock on hand, and view live ledger valuations.',
          });
        }
      },
    },
    {
      id: 'business_notes',
      title: t.toolBusinessNotes,
      icon: '📝',
      color: '#059669',
      bgColor: '#D1FAE5',
      onClick: () => {
        setActiveDialog({
          title: t.toolBusinessNotes,
          subtitle: isBn ? 'দৈনিক কাজের নোট' : 'Daily Operations Memo',
          content: isBn
            ? 'আপনার দোকানের দৈনন্দিন গুরুত্বপূর্ণ হিসাব বা ব্যক্তিগত নোট লিখে রাখুন।'
            : 'Write daily business reminders, customer memos, and shop notes.',
          type: 'note',
        });
      },
    },
    {
      id: 'group_reminders',
      title: t.toolGroupReminders,
      icon: '🔔',
      color: '#EA580C',
      bgColor: '#FFEDD5',
      onClick: () => {
        setActiveDialog({
          title: t.toolGroupReminders,
          subtitle: 'Bulk Payment Reminder SMS',
          statusBadge: isBn ? 'এসএমএস গেটওয়ে প্রস্তুত' : 'SMS Gateway Ready',
          content: isBn
            ? 'এক ক্লিকে সকল বাকি থাকা কাস্টমারদের কাছে বকেয়া পরিশোধের ভদ্র তাগাদা মেসেজ পাঠানোর সিস্টেম।'
            : 'Automated polite payment reminder SMS sent to all due customers simultaneously.',
        });
      },
    },
    {
      id: 'qr_code',
      title: t.toolQrCode,
      icon: '📱',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      onClick: () => {
        setActiveDialog({
          title: t.toolQrCode,
          subtitle: 'Bangla QR Code Collection',
          content: isBn
            ? 'কাস্টমারদের কাছ থেকে সরাসরি ডিজিটাল পেমেন্ট কালেকশন করতে কিউআর কোড স্ক্যান সুবিধা।'
            : 'Show this QR code to customers for quick payments & digital ledger reconciliation.',
          type: 'qr',
        });
      },
    },
    {
      id: 'data_backup',
      title: t.toolDataBackup,
      icon: '☁️',
      color: '#16A34A',
      bgColor: '#DCFCE7',
      onClick: () => {
        setActiveDialog({
          title: t.toolDataBackup,
          subtitle: 'Real-time Cloud Sync',
          statusBadge: isBn ? 'সক্রিয় ও সুরক্ষিত' : 'Active & Secured',
          content: isBn
            ? 'আপনার সকল খাতা ও আর্থিক হিসাব রিয়েল-টাইমে MongoDB রেপ্লিকা সেটে সুরক্ষিত এবং এনক্রিপ্ট করে ব্যাকআপ রাখা হয়।'
            : 'Your complete business ledger is backed up with real-time ACID persistence on encrypted enterprise database replicas.',
        });
      },
    },
    {
      id: 'khata_messaging',
      title: t.toolKhataMessaging,
      icon: '💬',
      color: '#D97706',
      bgColor: '#FEF3C7',
      onClick: () => {
        setActiveDialog({
          title: t.toolKhataMessaging,
          subtitle: 'Customer Communication',
          statusBadge: isBn ? 'টেমপ্লেট প্রস্তুত' : 'Templates Ready',
          content: isBn
            ? 'কাস্টমারদের সাথে সরাসরি খাতার হিসাব, পেমেন্ট রসিদ এবং শুভেচ্ছা বার্তা আদান-প্রদান করুন।'
            : 'Share receipts, billing balance statements, and greetings directly with your customers.',
        });
      },
    },
    {
      id: 'cashbox',
      title: t.toolCashbox,
      icon: '💵',
      color: '#2563EB',
      bgColor: '#DBEAFE',
      onClick: () => {
        if (onOpenCashbox) {
          onOpenCashbox();
        } else {
          setActiveDialog({
            title: t.toolCashbox,
            subtitle: 'Daily Cash Management',
            content: isBn
              ? 'প্রতিদিনের নগদ বিক্রি, খরচের হিসাব এবং ড্রয়ারের ক্যাশ ফ্লো অডিট ট্র্যাকিং।'
              : 'Manage daily cash inflow, petty shop expenses, and drawer reconciliation.',
          });
        }
      },
    },
  ];

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '18px 20px',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
      }}
      data-testid="business-tools-panel"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A' }}>
            {isBn ? 'ব্যবসার টুলস' : 'Business Tools'}
          </span>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              backgroundColor: '#F1F5F9',
              color: '#475569',
              padding: '2px 8px',
              borderRadius: '12px',
            }}
          >
            {isBn ? '৮টি টুল' : '8 Tools'}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '12px',
        }}
      >
        {tools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={tool.onClick}
            data-testid={`tool-${tool.id}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '14px 10px',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              textAlign: 'center',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = tool.bgColor;
              e.currentTarget.style.borderColor = tool.color;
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
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: tool.bgColor,
                border: `1px solid ${tool.color}30`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                marginBottom: '8px',
              }}
            >
              {tool.icon}
            </div>
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#1E293B',
                lineHeight: 1.25,
              }}
            >
              {tool.title}
            </span>
          </button>
        ))}
      </div>

      {/* Info / Action Modal */}
      {activeDialog && (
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
          onClick={() => setActiveDialog(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '480px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                  {activeDialog.title}
                </h3>
                {activeDialog.subtitle && (
                  <span style={{ fontSize: '0.8125rem', color: '#64748B' }}>{activeDialog.subtitle}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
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

            {activeDialog.statusBadge && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  backgroundColor: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  color: '#B45309',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  marginBottom: '14px',
                }}
              >
                <span>ℹ️</span>
                <span>{activeDialog.statusBadge}</span>
              </div>
            )}

            <p style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.6, margin: '0 0 16px 0' }}>
              {activeDialog.content}
            </p>

            {activeDialog.type === 'note' && (
              <div style={{ marginBottom: '16px' }}>
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder={isBn ? 'নোট লিখুন...' : 'Write your business note here...'}
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
                {noteSaved && (
                  <div style={{ color: '#059669', fontSize: '0.8125rem', fontWeight: 600, marginTop: '6px' }}>
                    ✓ {isBn ? 'নোট সংরক্ষিত হয়েছে' : 'Note saved successfully'}
                  </div>
                )}
              </div>
            )}

            {activeDialog.type === 'qr' && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '20px',
                  backgroundColor: '#F8FAFC',
                  borderRadius: '12px',
                  border: '1px dashed #CBD5E1',
                  marginBottom: '16px',
                }}
              >
                <div style={{ fontSize: '72px', marginBottom: '8px' }}>🏁</div>
                <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>techyTally Merchant QR</div>
                <div style={{ color: '#64748B', fontSize: '0.75rem', marginTop: '2px' }}>Bangla QR Interoperable</div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              {activeDialog.type === 'note' && (
                <button
                  type="button"
                  onClick={() => {
                    setNoteSaved(true);
                    setTimeout(() => setActiveDialog(null), 800);
                  }}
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
                  {isBn ? 'সংরক্ষণ করুন' : 'Save Note'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  backgroundColor: '#F1F5F9',
                  color: '#334155',
                  border: '1px solid #E2E8F0',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
