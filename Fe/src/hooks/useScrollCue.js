import { useEffect } from 'react';

export function useScrollCue(dependency = []) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined' && window.scrollCue) {
        try {
          window.scrollCue.init({
            duration: 600,
            interval: -0.7,
            percentage: 0.85,
          });
          window.scrollCue.update();
        } catch (e) {
          // ignore
        }
      }
    }, 80);

    return () => clearTimeout(timer);
  }, dependency);
}

export default useScrollCue;
