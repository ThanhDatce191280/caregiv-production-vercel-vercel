/**
 * CareGiv Global Toast Utility
 * Strict Spec: "Toàn bộ thông báo hệ thống Frontend bắt buộc sử dụng toast(message, { duration: 1500 })"
 */

let listeners = [];
const recentToastMap = new Map();

export const toast = (message, options = {}) => {
  if (!message) return null;

  // Deduplicate: If identical message was triggered within last 1000ms, ignore duplicate
  const now = Date.now();
  const lastTime = recentToastMap.get(message);
  if (lastTime && now - lastTime < 1000) {
    return null;
  }
  recentToastMap.set(message, now);
  if (recentToastMap.size > 50) {
    for (const [msg, t] of recentToastMap) {
      if (now - t > 3000) recentToastMap.delete(msg);
    }
  }

  const duration = typeof options === 'number' ? options : (options.duration || 1500);
  const type = options.type || 'info';
  const id = Math.random().toString(36).substring(2, 9);

  const newToast = { id, message, type, duration };
  listeners.forEach((fn) => fn({ action: 'add', toast: newToast }));

  if (duration > 0) {
    setTimeout(() => {
      listeners.forEach((fn) => fn({ action: 'remove', id }));
    }, duration);
  }

  return id;
};

toast.success = (message, options = {}) => {
  const duration = typeof options === 'number' ? options : (options.duration || 1500);
  return toast(message, { ...options, type: 'success', duration });
};

toast.error = (message, options = {}) => {
  const duration = typeof options === 'number' ? options : (options.duration || 1500);
  return toast(message, { ...options, type: 'error', duration });
};

toast.warning = (message, options = {}) => {
  const duration = typeof options === 'number' ? options : (options.duration || 1500);
  return toast(message, { ...options, type: 'warning', duration });
};

toast.info = (message, options = {}) => {
  const duration = typeof options === 'number' ? options : (options.duration || 1500);
  return toast(message, { ...options, type: 'info', duration });
};

export const subscribeToast = (listener) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
};

export default toast;
