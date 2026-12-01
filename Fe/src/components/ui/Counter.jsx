// Migrated from: index.html lines 926–949, custom.js lines 109–133
// HTML->JSX conversion: class -> className, counter animation via IntersectionObserver
import React from 'react';
import { useCounter } from '../../hooks/useCounter';

export function Counter({ target, suffix = '' }) {
  const { count, elementRef } = useCounter(target);

  return (
    <h2 className="count" ref={elementRef}>
      <span className="counter">{count}</span>
      {suffix}
    </h2>
  );
}

export default Counter;
