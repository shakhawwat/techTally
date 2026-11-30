import React, { useState, useEffect, useRef } from 'react';

interface BarcodeSearchProps {
  isBengali: boolean;
  onScan: (barcodeOrSku: string) => void;
  isLoading?: boolean;
}

export const BarcodeSearch: React.FC<BarcodeSearchProps> = ({
  isBengali,
  onScan,
  isLoading = false,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [autoAdd, setAutoAdd] = useState(true);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // USB Scanner rapid keystroke detector
  const barcodeBufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in standard text inputs other than our barcode input
      const target = e.target as HTMLElement;
      const isOtherInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
        target !== inputRef.current;

      if (isOtherInput) return;

      const currentTime = Date.now();
      const diff = currentTime - lastKeyTimeRef.current;
      lastKeyTimeRef.current = currentTime;

      // Scanners typically send characters < 40ms apart
      if (diff > 50) {
        barcodeBufferRef.current = '';
      }

      if (e.key === 'Enter') {
        if (barcodeBufferRef.current.length >= 3) {
          e.preventDefault();
          const code = barcodeBufferRef.current.trim();
          barcodeBufferRef.current = '';
          setLastScanned(code);
          onScan(code);
        }
      } else if (e.key.length === 1) {
        barcodeBufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onScan]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim();
    if (!code) return;
    setLastScanned(code);
    onScan(code);
    setManualCode('');
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        padding: '12px 16px',
        border: '1px solid #E2E8F0',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <span
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '1rem',
              color: '#64748B',
            }}
          >
            📷
          </span>
          <input
            ref={inputRef}
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder={
              isBengali
                ? 'বারকোড স্ক্যান করুন বা SKU/বারকোড লিখুন...'
                : 'Scan barcode with USB scanner or type SKU/barcode...'
            }
            style={{
              width: '100%',
              padding: '10px 14px 10px 38px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.875rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !manualCode.trim()}
          style={{
            padding: '10px 18px',
            backgroundColor: '#16C2FF',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: manualCode.trim() ? 'pointer' : 'not-allowed',
            opacity: manualCode.trim() ? 1 : 0.6,
            whiteSpace: 'nowrap',
          }}
        >
          {isLoading ? (isBengali ? 'খোঁজা হচ্ছে...' : 'Searching...') : (isBengali ? 'স্ক্যান যোগ' : 'Scan & Add')}
        </button>
      </form>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={autoAdd}
            onChange={(e) => setAutoAdd(e.target.checked)}
          />
          <span>{isBengali ? 'স্বয়ংক্রিয় কার্টে যোগ (Auto-Add)' : 'Auto-Add to cart upon scan'}</span>
        </label>

        {lastScanned && (
          <span style={{ color: '#0284C7', fontWeight: 600 }}>
            {isBengali ? 'সর্বশেষ স্ক্যান:' : 'Last Scanned:'} {lastScanned}
          </span>
        )}
      </div>
    </div>
  );
};
