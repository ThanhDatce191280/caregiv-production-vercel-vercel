// Migrated from: custom.js, lines 316–351
import { useState, useEffect } from 'react';

export function useRtlMode() {
  const [rtlMode, setRtlMode] = useState(() => {
    return localStorage.getItem('for_rtl') || 'ltr';
  });

  useEffect(() => {
    document.documentElement.className = rtlMode;
    localStorage.setItem('for_rtl', rtlMode);
  }, [rtlMode]);

  const toggleRtl = () => {
    setRtlMode((prev) => (prev === 'rtl' ? 'ltr' : 'rtl'));
  };

  return {
    rtlMode,
    isRtl: rtlMode === 'rtl',
    toggleRtl,
    buttonText: rtlMode === 'rtl' ? 'Switch To LTR' : 'Switch To RTL',
  };
}
