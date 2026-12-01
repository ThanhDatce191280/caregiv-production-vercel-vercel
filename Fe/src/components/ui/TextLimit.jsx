// Migrated from: custom.js lines 44–68, various HTML paragraphs with class="text_limit"
// HTML->JSX conversion: class -> className, dynamic toggle state
import React, { useState } from 'react';

export function TextLimit({ text, limit = 20, className = 'text_limit' }) {
  const [expanded, setExpanded] = useState(false);

  if (!text) return null;

  const words = text.trim().split(/\s+/);
  if (words.length <= limit) {
    return <p className={className}>{text}</p>;
  }

  const shortText = words.slice(0, limit).join(' ') + '...';

  return (
    <p className={className}>
      {expanded ? text : shortText}{' '}
      <span
        className="less-show-btn"
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          setExpanded(!expanded);
        }}
      >
        {expanded ? 'Less' : 'Show'}
      </span>
    </p>
  );
}

export default TextLimit;
