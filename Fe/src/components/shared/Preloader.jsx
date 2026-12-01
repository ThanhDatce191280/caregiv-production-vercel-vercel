// Migrated from: index.html lines 22–28, custom.js lines 37–42
// HTML->JSX conversion: class -> className, self-closing img, loaded fadeout/removal
import React, { useState, useEffect } from 'react';

export function Preloader() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  if (!loading) return null;

  return (
    <div id="preloader">
      <div className="preloader">
        <img src="/assets/images/preloader.gif" alt="preloader" />
      </div>
    </div>
  );
}

export default Preloader;
