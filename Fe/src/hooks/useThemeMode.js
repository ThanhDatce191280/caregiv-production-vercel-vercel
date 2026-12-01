// Migrated from: custom.js, lines 288–314
import { useState, useEffect } from 'react';

export function useThemeMode() {
  const [mode, setMode] = useState(() => {
    return localStorage.getItem('for_mode') || 'for-light';
  });

  useEffect(() => {
    document.body.setAttribute('for-dark-light-data-mode', mode);
    localStorage.setItem('for_mode', mode);
  }, [mode]);

  const toggleTheme = () => {
    setMode((prev) => (prev === 'for-dark' ? 'for-light' : 'for-dark'));
  };

  return {
    mode,
    isDark: mode === 'for-dark',
    toggleTheme,
    buttonText: mode === 'for-dark' ? 'Switch To Light' : 'Switch To Dark',
  };
}
