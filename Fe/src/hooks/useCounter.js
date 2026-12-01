// Migrated from: custom.js, lines 109–133
import { useEffect, useRef, useState } from 'react';

export function useCounter(targetValue, duration = 2000) {
  const [count, setCount] = useState(0);
  const elementRef = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const target = parseInt(targetValue, 10);
    if (isNaN(target)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated.current) {
            hasAnimated.current = true;
            const step = target / 200;
            let current = 0;

            const timer = setInterval(() => {
              current += step;
              if (current >= target) {
                setCount(target);
                clearInterval(timer);
              } else {
                setCount(Math.floor(current));
              }
            }, 10);

            if (elementRef.current) {
              observer.unobserve(elementRef.current);
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [targetValue, duration]);

  return { count, elementRef };
}
