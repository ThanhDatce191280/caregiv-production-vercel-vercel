import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Ensures every navigation to a new page or tab instantly scrolls to the top.
 * Prevents preserving previous page's scroll offset on client-side routing.
 */
export function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    // Disable browser automatic scroll restoration to avoid jumping to old positions
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      try {
        window.history.scrollRestoration = 'manual';
      } catch (e) {
        // Ignore if restricted
      }
    }

    const scrollToTopAction = () => {
      if (hash) {
        const id = hash.replace('#', '');
        const targetElement = document.getElementById(id);
        if (targetElement) {
          targetElement.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }

      // 1. Instant scroll on window / viewport
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant',
      });

      // 2. Direct DOM scroll reset for html and body
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
      }

      // 3. Scrollable inner containers (e.g. .dashboard-content, .modal, custom scroll areas)
      const scrollableElements = document.querySelectorAll(
        '.dashboard-content, .main-content, #root, main, .page-wrapper'
      );
      scrollableElements.forEach((el) => {
        if (el && typeof el.scrollTo === 'function') {
          el.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      });
    };

    // Immediate scroll
    scrollToTopAction();

    // Secondary scroll after DOM paint to handle async-rendered content or layout shifts
    const rafId = requestAnimationFrame(() => {
      scrollToTopAction();
    });

    const timer = setTimeout(() => {
      scrollToTopAction();
    }, 50);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [pathname, search, hash]);

  return null;
}

export default ScrollToTop;

