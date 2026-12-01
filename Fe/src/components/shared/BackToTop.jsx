// Migrated from: index.html lines 1808–1812, custom.js lines 18–35
// HTML->JSX conversion: class -> className, onClick smooth scroll, dynamic opacity
import React from 'react';
import { useBackToTop } from '../../hooks/useBackToTop';

export function BackToTop() {
  const { isVisible, scrollToTop } = useBackToTop(280, 140);

  return (
    <button
      type="button"
      id="backtotop"
      onClick={scrollToTop}
      style={{
        opacity: isVisible ? '1' : '0',
        visibility: isVisible ? 'visible' : 'hidden',
        pointerEvents: isVisible ? 'auto' : 'none',
        transition: 'opacity 0.25s ease, visibility 0.25s ease',
      }}
      aria-label="Lên đầu trang"
    >
      <i className="ti ti-arrow-narrow-up"></i>
    </button>
  );
}

export default BackToTop;
