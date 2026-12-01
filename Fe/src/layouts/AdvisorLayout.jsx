import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import { getStoredUser, getToken, setStoredAuth } from '../utils/auth';
import { authService } from '../services/authService';
import { api } from '../utils/api';
import ProfileModal from '../components/shared/ProfileModal';
import NotificationBell from '../components/shared/NotificationBell';
import ScrollToTop from '../components/shared/ScrollToTop';
import toast from '../utils/toast';
import '../styles/dashboard-layout.css';

export function AdvisorLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser());

  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  useEffect(() => {
    const syncProfile = async () => {
      try {
        const token = getToken();
        if (token) {
          const profile = await api.get('/api/users/me').catch(() => null);
          if (profile) {
            const stored = getStoredUser() || {};
            const merged = { ...stored, ...profile, avatarUrl: profile.avatarUrl || stored.avatarUrl };
            setUser(merged);
            setStoredAuth(token, merged);
          }
        }
      } catch (e) {
        // silent
      }
    };
    syncProfile();

    const handleAuthChange = () => {
      setUser(getStoredUser());
    };
    window.addEventListener('caregiv_auth_change', handleAuthChange);
    return () => window.removeEventListener('caregiv_auth_change', handleAuthChange);
  }, []);

  const handleLogout = () => {
    authService.logout();
    toast.success('Đã đăng xuất khỏi tài khoản Ban Cố Vấn.', { duration: 1500 });
    navigate(ROUTES.HOME);
  };

  const navSections = [
    {
      group: 'THẨM ĐỊNH NĂNG LỰC',
      items: [
        {
          path: ROUTES.ADVISOR_APPROVALS,
          label: 'Duyệt Bằng Cấp & Huy Hiệu',
          icon: 'ti-certificate',
          alias: ['/advisor', '/advisor/dashboard', '/advisor/approvals'],
        },
      ],
    },
    {
      group: 'DANH MỤC & TIÊU CHUẨN',
      items: [
        { path: ROUTES.ADVISOR_BADGES, label: 'Khung 7 Cấp Huy Hiệu', icon: 'ti-medal' },
        { path: ROUTES.ADVISOR_TRAINING, label: 'Tiêu Chuẩn Đào Tạo SOP', icon: 'ti-school' },
      ],
    },
  ];

  return (
    <div className="dashboard-wrapper">
      <ScrollToTop />
      {/* Profile Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />

      {/* 1. Left Dark Sidebar */}
      <aside className={`dashboard-sidebar ${collapsed ? 'collapsed' : ''}`}>
        {/* Brand Header */}
        <div className="dashboard-sidebar-header">
          {collapsed ? (
            <button
              type="button"
              className="dashboard-toggle-btn m-auto"
              onClick={() => setCollapsed(false)}
              title="Mở rộng menu"
            >
              <i className="ti ti-layout-sidebar-left-expand fs-4"></i>
            </button>
          ) : (
            <>
              <Link to={ROUTES.HOME} className="dashboard-brand">
                <div className="dashboard-brand-icon">
                  <i className="ti ti-shield-check"></i>
                </div>
                <span className="dashboard-brand-text">
                  Care<span className="dashboard-brand-accent">Giv</span>
                </span>
              </Link>
              <button
                type="button"
                className="dashboard-toggle-btn"
                onClick={() => setCollapsed(true)}
                title="Thu gọn menu"
              >
                <i className="ti ti-menu-2"></i>
              </button>
            </>
          )}
        </div>

        {/* Navigation Items */}
        <div className="dashboard-sidebar-body">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="mb-3">
              {!collapsed && (
                <div className="dashboard-nav-group-title">{section.group}</div>
              )}
              {section.items.map((item, iIdx) => {
                const isActive = item.alias
                  ? item.alias.includes(currentPath)
                  : currentPath === item.path;

                return (
                  <Link
                    key={iIdx}
                    to={item.path}
                    className={`dashboard-nav-item ${isActive ? 'active' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <i className={`ti ${item.icon}`}></i>
                    {!collapsed && <span>{item.label}</span>}
                    {!collapsed && item.badge && (
                      <span className="dashboard-nav-badge">{item.badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}

          {/* Quick Profile Link in Sidebar */}
          <div className="mb-3">
            {!collapsed && <div className="dashboard-nav-group-title">TÀI KHOẢN</div>}
            <button
              type="button"
              className="dashboard-nav-item w-100 text-start bg-transparent border-0"
              onClick={() => setProfileModalOpen(true)}
              title={collapsed ? 'Hồ sơ & Đổi mật khẩu' : undefined}
            >
              <i className="ti ti-user-cog"></i>
              {!collapsed && <span>Hồ Sơ Cố Vấn</span>}
            </button>
          </div>
        </div>

        {/* Footer Logout */}
        <div className="dashboard-sidebar-footer">
          <button
            type="button"
            className="dashboard-logout-btn"
            onClick={handleLogout}
            title={collapsed ? 'Đăng xuất' : undefined}
          >
            <i className="ti ti-logout"></i>
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* 2. Main Area */}
      <div className="dashboard-main">
        {/* Top Header */}
        <header className="dashboard-header">
          {/* Title Area */}
          <div className="d-flex align-items-center gap-2">
            <div className="p-2 rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center" style={{ width: 38, height: 38 }}>
              <i className="ti ti-award fs-5"></i>
            </div>
            <div>
              <h6 className="fw-bold mb-0 text-dark">Hội Đồng Cố Vấn Chuyên Môn Y Khoa</h6>
              <span className="text-muted small" style={{ fontSize: '11px' }}>Thẩm định văn bằng & Cấp huy hiệu chuyên môn</span>
            </div>
          </div>

          {/* Header Action Icons */}
          <div className="dashboard-header-actions ms-auto">
            <NotificationBell role="ADVISOR" />

            <div className="vr mx-1" style={{ height: '24px', opacity: 0.2 }}></div>

            {/* Advisor User Chip */}
            <div
              className="dashboard-user-chip"
              onClick={() => setProfileModalOpen(true)}
              title="Nhấn để xem Hồ sơ & Đổi mật khẩu"
            >
              <div
                className="dashboard-user-avatar d-flex align-items-center justify-content-center overflow-hidden position-relative flex-shrink-0"
                style={{ backgroundColor: '#0284c7' }}
              >
                <span style={{ color: '#fff', fontWeight: 'bold', fontSize: '13px', userSelect: 'none' }}>
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'C'}
                </span>
                {user?.avatarUrl && (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}
              </div>
              <div className="d-none d-md-block text-start lh-1">
                <div className="fw-bold text-dark" style={{ fontSize: '0.85rem' }}>
                  {user?.fullName || 'GS.TS Ban Cố Vấn Y Dược'}
                </div>
                <small className="text-info fw-bold" style={{ fontSize: '0.72rem' }}>
                  Ban Cố Vấn Chuyên Môn
                </small>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content Outlet */}
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdvisorLayout;

