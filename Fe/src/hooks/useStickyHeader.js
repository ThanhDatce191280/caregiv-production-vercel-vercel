// Migrated from: custom.js, lines 6–16
import { useEffect, useState } from 'react';

export function useStickyHeader(showThreshold = 120, hideThreshold = 50, resetKey = null) {
  const [isSticky, setIsSticky] = useState(false);

  // Reset sticky state immediately whenever route/resetKey changes
  useEffect(() => {
    setIsSticky(false);
  }, [resetKey]);

  useEffect(() => {
    let ticking = false;

    const checkScroll = () => {
      const scrollTop = window.scrollY || document.documentElement?.scrollTop || document.body?.scrollTop || 0;
      setIsSticky((prev) => {
        if (!prev && scrollTop > showThreshold) return true;
        if (prev && scrollTop < hideThreshold) return false;
        return prev;
      });
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(checkScroll);
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    checkScroll();
    const timer = setTimeout(checkScroll, 50);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timer);
    };
  }, [showThreshold, hideThreshold, resetKey]);

  return isSticky;
}
