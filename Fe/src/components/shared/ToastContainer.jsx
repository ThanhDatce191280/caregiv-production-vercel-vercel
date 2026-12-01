import React, { useState, useEffect } from 'react';
import { subscribeToast } from '../../utils/toast';

export function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const unsubscribe = subscribeToast(({ action, toast: newToast, id }) => {
      if (action === 'add') {
        setToasts((prev) => {
          if (prev.some((t) => t.message === newToast.message)) {
            return prev;
          }
          return [...prev, newToast];
        });
      } else if (action === 'remove') {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }
    });

    return () => unsubscribe();
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        maxWidth: '380px',
        width: 'calc(100vw - 40px)',
      }}
    >
      {toasts.map((t) => {
        let bgColor = '#1e293b';
        let icon = 'ti-info-circle';
        let borderColor = '#3b82f6';

        if (t.type === 'success') {
          bgColor = '#064e3b';
          borderColor = '#10b981';
          icon = 'ti-circle-check';
        } else if (t.type === 'error') {
          bgColor = '#7f1d1d';
          borderColor = '#ef4444';
          icon = 'ti-alert-circle';
        } else if (t.type === 'warning') {
          bgColor = '#78350f';
          borderColor = '#f59e0b';
          icon = 'ti-alert-triangle';
        }

        return (
          <div
            key={t.id}
            style={{
              backgroundColor: bgColor,
              color: '#ffffff',
              borderRadius: '8px',
              borderLeft: `4px solid ${borderColor}`,
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '14px',
              fontWeight: 500,
              animation: 'fadeInSlide 0.25s ease-out',
            }}
          >
            <i className={`ti ${icon}`} style={{ fontSize: '20px', color: borderColor }}></i>
            <div style={{ flex: 1, wordBreak: 'break-word', lineHeight: 1.4 }}>
              {t.message}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffffaa',
                cursor: 'pointer',
                padding: '2px',
              }}
            >
              <i className="ti ti-x"></i>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default ToastContainer;
