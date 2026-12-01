import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import toast from '../../utils/toast';

export function NotificationBell({ role = 'USER' }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/api/notifications/unread-count');
      setUnreadCount(res?.unreadCount || 0);
    } catch (e) {
      // silent
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/notifications');
      const list = Array.isArray(res) ? res : (res?.data || []);
      setNotifications(list);
    } catch (e) {
      console.error('Lỗi khi tải thông báo:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    // Polling nhẹ mỗi 30 giây để cập nhật thông báo mới theo thời gian thực
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    if (!open) {
      fetchNotifications();
    }
    setOpen(!open);
  };

  const handleMarkAsRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.put(`/api/notifications/${notif.id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (e) {
        // silent
      }
    }
    if (notif.actionUrl) {
      setOpen(false);
      navigate(notif.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc.', { duration: 1500 });
    } catch (e) {
      toast.error('Lỗi khi cập nhật trạng thái thông báo.', { duration: 1500 });
    }
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'EKYC_APPROVED':
        return { icon: 'ti-shield-check', color: '#16a34a', bg: '#dcfce7' };
      case 'EKYC_REJECTED':
        return { icon: 'ti-alert-triangle', color: '#dc2626', bg: '#fee2e2' };
      case 'EKYC_SUBMITTED':
        return { icon: 'ti-clock', color: '#0284c7', bg: '#e0f2fe' };
      case 'SHIFT_NEW':
      case 'BOOKING':
        return { icon: 'ti-calendar-event', color: '#0d9488', bg: '#ccfbf1' };
      case 'WALLET':
        return { icon: 'ti-wallet', color: '#d97706', bg: '#fef3c7' };
      case 'BADGE_AWARDED':
        return { icon: 'ti-medal', color: '#0284c7', bg: '#e0f2fe' };
      case 'BADGE_DEMOTED':
        return { icon: 'ti-arrow-down-circle', color: '#dc2626', bg: '#fee2e2' };
      case 'PROMOTION_FROZEN':
        return { icon: 'ti-lock', color: '#d97706', bg: '#fef3c7' };
      default:
        return { icon: 'ti-bell', color: '#4f46e5', bg: '#e0e7ff' };
    }
  };

  const formatRelativeTime = (timeStr) => {
    if (!timeStr) return 'Vừa xong';
    const date = new Date(timeStr);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    if (diffSec < 60) return 'Vừa xong';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
    return date.toLocaleDateString('vi-VN');
  };

  return (
    <div className="position-relative" ref={dropdownRef}>
      <button
        type="button"
        className="dashboard-icon-btn position-relative"
        title="Thông báo hệ thống"
        onClick={handleToggle}
        style={{ cursor: 'pointer' }}
      >
        <i className="ti ti-bell fs-5"></i>
        {unreadCount > 0 && (
          <span
            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
            style={{ fontSize: '0.68rem', padding: '0.25em 0.5em', minWidth: '18px' }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="dropdown-menu show p-0 shadow-lg border-0 rounded-4 position-absolute end-0 mt-2"
          style={{
            width: '360px',
            maxWidth: '90vw',
            zIndex: 1055,
            backgroundColor: '#ffffff',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
          }}
        >
          {/* Header */}
          <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light rounded-top-4">
            <div className="d-flex align-items-center gap-2">
              <i className="ti ti-bell-ringing text-primary fs-5"></i>
              <strong className="text-dark small">Thông báo hệ thống</strong>
              {unreadCount > 0 && (
                <span className="badge bg-danger-subtle text-danger rounded-pill small">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none small text-primary fw-semibold"
                style={{ fontSize: '0.78rem' }}
                onClick={handleMarkAllRead}
              >
                Đọc tất cả
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
            {loading ? (
              <div className="text-center py-4 text-muted">
                <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
                <div className="small">Đang tải thông báo...</div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <i className="ti ti-bell-off fs-1 d-block mb-2 text-secondary opacity-50"></i>
                <span className="small">Không có thông báo mới nào.</span>
              </div>
            ) : (
              notifications.map((n) => {
                const style = getIconForType(n.type);
                return (
                  <div
                    key={n.id}
                    className={`p-3 border-bottom d-flex align-items-start gap-3 text-decoration-none cursor-pointer ${
                      !n.isRead ? 'bg-light-subtle' : ''
                    }`}
                    style={{
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                      backgroundColor: !n.isRead ? '#f8fafc' : '#ffffff',
                    }}
                    onClick={() => handleMarkAsRead(n)}
                  >
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{
                        width: '38px',
                        height: '38px',
                        backgroundColor: style.bg,
                        color: style.color,
                      }}
                    >
                      <i className={`ti ${style.icon} fs-5`}></i>
                    </div>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex justify-content-between align-items-baseline mb-1">
                        <strong className="text-dark small text-truncate" style={{ maxWidth: '190px' }}>
                          {n.title}
                        </strong>
                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-muted small mb-0 lh-sm" style={{ fontSize: '0.8rem' }}>
                        {n.message}
                      </p>
                    </div>
                    {!n.isRead && (
                      <span
                        className="rounded-circle bg-primary flex-shrink-0 mt-1"
                        style={{ width: '8px', height: '8px' }}
                      ></span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-top text-center bg-light rounded-bottom-4">
            <small className="text-muted" style={{ fontSize: '0.72rem' }}>
              Trung tâm thông báo thời gian thực CareGiv
            </small>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;

