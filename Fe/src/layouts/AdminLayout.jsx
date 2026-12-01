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

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser());

  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  // Auto-close mobile sidebar whenever pathname changes
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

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
    toast.success('Đã đăng xuất khỏi tài khoản Quản trị.', { duration: 1500 });
    navigate(ROUTES.HOME);
  };

  const navSections = [
    {
      group: 'ĐIỀU HÀNH CHÍNH',
      items: [
        { path: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard', icon: 'ti-layout-grid', alias: ['/admin', '/admin/dashboard'] },
        { path: ROUTES.ADMIN_LIVE_MAP, label: 'Bản đồ Giám sát Live', icon: 'ti-map-pin-2' },
        { path: ROUTES.ADMIN_QA_ALERTS, label: 'Cảnh báo Bất thường', icon: 'ti-alert-circle' },
        { path: ROUTES.ADMIN_EKYC, label: 'Quản lý Hộ lý & eKYC', icon: 'ti-id', badge: '05' },
        { path: ROUTES.ADMIN_VOUCHERS, label: 'Quản lý Voucher', icon: 'ti-ticket' },
        { path: ROUTES.ADMIN_DISPUTES, label: 'Xử lý Khiếu nại', icon: 'ti-scale', badge: '02' },
      ],
    },
    {
      group: 'ĐÀO TẠO & NỘI DUNG',
      items: [
        { path: ROUTES.ADMIN_TRAINING, label: 'Đào Tạo & Quiz SOP', icon: 'ti-school' },
        { path: ROUTES.ADMIN_BADGES, label: 'Bộ 7 Cấp Huy Hiệu', icon: 'ti-medal' },
        { path: ROUTES.ADMIN_BLOGS, label: 'Quản Lý Blog Sức Khỏe', icon: 'ti-news' },
        { path: ROUTES.ADMIN_MASTER_DATA, label: 'Dữ Liệu Danh Mục', icon: 'ti-database' },
      ],
    },
    {
      group: 'THƯƠNG MẠI & ĐỐI TÁC B2B',
      items: [
        { path: ROUTES.ADMIN_COMMERCE, label: 'Vật Tư & Affiliate TMĐT', icon: 'ti-shopping-bag' },
      ],
    },
    {
      group: 'HỆ THỐNG & CÀI ĐẶT',
      items: [
        { path: ROUTES.ADMIN_CONFIGS, label: 'Cấu hình & Escrow', icon: 'ti-settings' },
        { path: ROUTES.ADMIN_USERS, label: 'Quản lý Người dùng', icon: 'ti-users' },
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

      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="dashboard-sidebar-backdrop d-lg-none"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* 1. Left Dark Sidebar */}
      <aside className={`dashboard-sidebar ${collapsed ? 'collapsed' : ''} ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        {/* Brand Header */}
        <div className="dashboard-sidebar-header">
          {collapsed ? (
            <button
              type="button"
              className="dashboard-toggle-btn m-auto d-none d-lg-flex"
              onClick={() => setCollapsed(false)}
              title="Mở rộng menu"
            >
              <i className="ti ti-layout-sidebar-left-expand fs-4"></i>
            </button>
          ) : (
            <>
              <Link to={ROUTES.HOME} className="dashboard-brand" onClick={() => setMobileSidebarOpen(false)}>
                <div className="dashboard-brand-icon">
                  <i className="ti ti-shield-check"></i>
                </div>
                <span className="dashboard-brand-text">
                  Care<span className="dashboard-brand-accent">Giv</span>
                </span>
              </Link>
              {/* Desktop Collapse Toggle */}
              <button
                type="button"
                className="dashboard-toggle-btn d-none d-lg-flex"
                onClick={() => setCollapsed(true)}
                title="Thu gọn menu"
              >
                <i className="ti ti-menu-2"></i>
              </button>
              {/* Mobile Close Button */}
              <button
                type="button"
                className="dashboard-toggle-btn d-lg-none ms-auto text-white"
                onClick={() => setMobileSidebarOpen(false)}
                title="Đóng menu"
              >
                <i className="ti ti-x fs-4"></i>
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
                    onClick={() => setMobileSidebarOpen(false)}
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
              onClick={() => {
                setMobileSidebarOpen(false);
                setProfileModalOpen(true);
              }}
              title={collapsed ? 'Hồ sơ & Đổi mật khẩu' : undefined}
            >
              <i className="ti ti-user-cog"></i>
              {!collapsed && <span>Hồ Sơ & Đổi MK</span>}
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
          {/* Mobile Hamburger Toggle Button */}
          <button
            type="button"
            className="dashboard-mobile-toggle-btn d-lg-none btn btn-light border p-2 me-2 rounded-3 text-dark d-flex align-items-center justify-content-center"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Mở menu quản trị"
          >
            <i className="ti ti-menu-2 fs-5"></i>
          </button>

          <Link
            to={ROUTES.ADMIN_DASHBOARD}
            className="d-lg-none d-flex align-items-center gap-1.5 text-decoration-none me-auto"
          >
            <span
              style={{
                fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
                fontWeight: 800,
                fontSize: "24px",
                letterSpacing: "-0.5px",
                lineHeight: 1,
                color: "#1c252e",
                userSelect: "none",
              }}
            >
              Care<span style={{ color: "#068075" }}>Giv</span>
            </span>
          </Link>

          {/* Search Box (Desktop only) */}
          <div className="dashboard-search-box d-none d-md-flex">
            <i className="ti ti-search"></i>
            <input
              type="text"
              placeholder="Tìm kiếm mã ca trực, người dùng, hồ sơ eKYC..."
            />
          </div>

          {/* Header Action Icons */}
          <div className="dashboard-header-actions">
            <button
              type="button"
              className="dashboard-icon-btn d-none d-sm-flex"
              title="Ngôn ngữ: Tiếng Việt"
              onClick={() => toast.info('Hệ thống đang hoạt động với Tiếng Việt', { duration: 1500 })}
            >
              <span style={{ fontSize: '13px', fontWeight: 700 }}>VI</span>
            </button>

            <button
              type="button"
              className="dashboard-icon-btn d-none d-sm-flex"
              title="Toàn màn hình"
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch(() => {});
                } else {
                  document.exitFullscreen().catch(() => {});
                }
              }}
            >
              <i className="ti ti-arrows-maximize"></i>
            </button>

            <NotificationBell role="ADMIN" />

            <div className="vr mx-1" style={{ height: '24px', opacity: 0.2 }}></div>

            {/* Admin User Chip (Clicking opens ProfileModal) */}
            <div
              className="dashboard-user-chip"
              onClick={() => setProfileModalOpen(true)}
              title="Nhấn để xem Hồ sơ & Đổi mật khẩu"
            >
              <div
                className="dashboard-user-avatar d-flex align-items-center justify-content-center overflow-hidden position-relative flex-shrink-0"
                style={{ backgroundColor: '#dc2626' }}
              >
                <span style={{ color: '#fff', fontWeight: 'bold', fontSize: '13px', userSelect: 'none' }}>
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'A'}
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
                  {user?.fullName || 'Quản Trị Viên CareGiv'}
                </div>
                <small className="text-danger fw-bold" style={{ fontSize: '0.72rem' }}>
                  Administrator
                </small>
              </div>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
