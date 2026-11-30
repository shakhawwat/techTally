import React, { useState } from 'react';
import type { POSSessionPublic, POSTerminalPublic } from '@techytally/contracts';
import { posApiService } from '../services/posApiService';

interface PosSessionModalProps {
  businessId: string;
  activeSession: POSSessionPublic | null;
  terminals: POSTerminalPublic[];
  isBengali: boolean;
  onSessionUpdated: (session: POSSessionPublic | null) => void;
  onClose: () => void;
}

export const PosSessionModal: React.FC<PosSessionModalProps> = ({
  businessId,
  activeSession,
  terminals,
  isBengali,
  onSessionUpdated,
  onClose,
}) => {
  const [openingCashStr, setOpeningCashStr] = useState('0');
  const [selectedTerminalId, setSelectedTerminalId] = useState<string>(
    terminals[0]?.id || ''
  );
  const [openingNote, setOpeningNote] = useState('');

  const [closingCashStr, setClosingCashStr] = useState('');
  const [closingNote, setClosingNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatMoney = (minor: number) => {
    return `৳${(minor / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const openingMinor = Math.round((parseFloat(openingCashStr) || 0) * 100);
      const res = await posApiService.openSession(businessId, {
        terminalPublicId: selectedTerminalId || undefined,
        openingCashMinor: openingMinor,
        openingNote: openingNote.trim() || undefined,
      });

      if (res.success && res.data) {
        onSessionUpdated(res.data);
        onClose();
      } else {
        setError(res.error?.message || 'Failed to open session');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to open session');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const closingMinor = closingCashStr
        ? Math.round(parseFloat(closingCashStr) * 100)
        : undefined;

      const res = await posApiService.closeSession(businessId, {
        sessionPublicId: activeSession.id,
        closingCashMinor: closingMinor,
        closingNote: closingNote.trim() || undefined,
      });

      if (res.success) {
        onSessionUpdated(null);
        onClose();
      } else {
        setError(res.error?.message || 'Failed to close session');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to close session');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '480px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.25rem' }}>⏱️</span>
            <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0F172A' }}>
              {isBengali ? 'ক্যাশিয়ার শিফট সেশন' : 'Cashier Shift Session'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 10px',
              backgroundColor: '#F1F5F9',
              color: '#475569',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px', overflowY: 'auto' }}>
          {error && (
            <div
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: '8px',
                padding: '10px',
                fontSize: '0.8rem',
                color: '#B91C1C',
                fontWeight: 600,
                marginBottom: '14px',
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {activeSession ? (
            /* Close Shift Workflow */
            <form onSubmit={handleCloseSession} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Active Session Status Card */}
              <div
                style={{
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  borderRadius: '12px',
                  padding: '14px',
                  fontSize: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 800, color: '#065F46' }}>
                    🟢 {isBengali ? 'শিফট সক্রিয় আছে' : 'Shift Currently OPEN'}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#047857' }}>
                    {new Date(activeSession.openedAt).toLocaleTimeString()}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem', color: '#065F46' }}>
                  <div>
                    {isBengali ? 'মোট বিক্রি সংখ্যা:' : 'Sales Count:'} <strong>{activeSession.salesCount}</strong>
                  </div>
                  <div>
                    {isBengali ? 'মোট বিক্রি:' : 'Total Volume:'} <strong>{formatMoney(activeSession.totalSalesMinor)}</strong>
                  </div>
                  <div>
                    {isBengali ? 'নগদ গ্রহণ:' : 'Cash Collected:'} <strong>{formatMoney(activeSession.cashSalesMinor)}</strong>
                  </div>
                  <div>
                    {isBengali ? 'বাকি বিক্রি:' : 'Credit Issued:'} <strong>{formatMoney(activeSession.creditSalesMinor)}</strong>
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'গণনাকৃত ক্যাশ ড্রয়ার ব্যালেন্স (Closing Cash ৳):' : 'Counted Drawer Cash (৳):'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={closingCashStr}
                  onChange={(e) => setClosingCashStr(e.target.value)}
                  placeholder={isBengali ? 'যেমন: ৫০০০' : 'e.g. 5000'}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '1rem',
                    fontWeight: 700,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'শিফট সমাপ্তির মন্তব্য (Closing Note):' : 'Closing Note:'}
                </label>
                <input
                  type="text"
                  value={closingNote}
                  onChange={(e) => setClosingNote(e.target.value)}
                  placeholder={isBengali ? 'যেমন: শিফট মেলানো হয়েছে' : 'Shift reconciled cleanly'}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  marginTop: '8px',
                }}
              >
                {isSubmitting
                  ? (isBengali ? 'শিফট বন্ধ হচ্ছে...' : 'Closing Shift...')
                  : (isBengali ? 'শিফট বন্ধ করুন (Close Shift)' : 'Close Shift')}
              </button>
            </form>
          ) : (
            /* Open Shift Workflow */
            <form onSubmit={handleOpenSession} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '14px',
                  fontSize: '0.85rem',
                  color: '#64748B',
                }}
              >
                {isBengali
                  ? 'নতুন শিফট শুরু করতে ড্রয়ারের শুরুর ক্যাশ ও কাউন্টার টার্মিনাল নির্বাচন করুন।'
                  : 'Enter opening drawer cash balance to start a new cashier shift session.'}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'কাউন্টার টার্মিনাল (Terminal):' : 'Counter Terminal:'}
                </label>
                <select
                  value={selectedTerminalId}
                  onChange={(e) => setSelectedTerminalId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    outline: 'none',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  {terminals.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.terminalName}
                    </option>
                  ))}
                  {terminals.length === 0 && (
                    <option value="">{isBengali ? 'কাউন্টার ১ (Default)' : 'Counter 1'}</option>
                  )}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'ড্রয়ারের শুরুর ক্যাশ (Opening Cash ৳):' : 'Opening Drawer Cash (৳):'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={openingCashStr}
                  onChange={(e) => setOpeningCashStr(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '1rem',
                    fontWeight: 700,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                  {isBengali ? 'মন্তব্য (Opening Note):' : 'Opening Note:'}
                </label>
                <input
                  type="text"
                  value={openingNote}
                  onChange={(e) => setOpeningNote(e.target.value)}
                  placeholder={isBengali ? 'যেমন: সকালের শিফট' : 'Morning shift start'}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  backgroundColor: '#16C2FF',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  marginTop: '8px',
                  boxShadow: '0 4px 12px rgba(22, 194, 255, 0.35)',
                }}
              >
                {isSubmitting
                  ? (isBengali ? 'শিফট শুরু হচ্ছে...' : 'Starting Shift...')
                  : (isBengali ? 'শিফট শুরু করুন (Start Shift)' : 'Start Shift Session')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
