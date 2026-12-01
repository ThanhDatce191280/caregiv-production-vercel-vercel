// Migrated from: custom.js, lines 192–205
import { useEffect } from 'react';

export function useImageCursor() {
  useEffect(() => {
    const serviceImgItems = document.querySelectorAll('.case-study-single-item-two');
    const cleanupFns = [];

    serviceImgItems.forEach((item) => {
      let isPending = false;
      if (item.children[3]) {
        item.children[3].style.pointerEvents = 'none';
        item.children[3].style.willChange = 'transform';
      }

      const handleMouseMove = (event) => {
        if (!isPending) {
          isPending = true;
          window.requestAnimationFrame(() => {
            const contentBox = item.getBoundingClientRect();
            const dx = event.clientX - contentBox.x;
            const dy = event.clientY - contentBox.y;
            if (item.children[3]) {
              item.children[3].style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
            }
            isPending = false;
          });
        }
      };

      item.addEventListener('mousemove', handleMouseMove, { passive: true });
      cleanupFns.push(() => item.removeEventListener('mousemove', handleMouseMove));
    });

    return () => {
      cleanupFns.forEach((fn) => fn());
    };
  }, []);
}

export default useImageCursor;
