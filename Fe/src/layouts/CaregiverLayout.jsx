import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import { getStoredUser, getToken, setStoredAuth } from '../utils/auth';
import { authService } from '../services/authService';
import { caregiverService } from '../services/caregiverService';
import { api } from '../utils/api';
import ProfileModal from '../components/shared/ProfileModal';
import NotificationBell from '../components/shared/NotificationBell';
import ScrollToTop from '../components/shared/ScrollToTop';
import toast from '../utils/toast';
import '../styles/dashboard-layout.css';

export function CaregiverLayout() {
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
          const [profile, cgProf] = await Promise.all([
            api.get('/api/users/me').catch(() => null),
            caregiverService.getMyProfile().catch(() => null),
          ]);
          if (profile || cgProf) {
            const stored = getStoredUser() || {};
            const ekycStatus = cgProf?.ekycStatus || profile?.ekycStatus || stored.ekycStatus;
            const merged = { ...stored, ...profile, ekycStatus, avatarUrl: profile?.avatarUrl || stored.avatarUrl };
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
    toast.success('Đã đăng xuất khỏi tài khoản Hộ lý.', { duration: 1500 });
    navigate(ROUTES.HOME);
  };

  const isEkycDone = user?.ekycStatus === 'VERIFIED' || user?.ekycStatus === 'APPROVED';

  const navSections = [
    {
      group: 'TÁC NGHIỆP HỘ LÝ',
      items: [
        { path: ROUTES.CAREGIVER_DASHBOARD, label: 'Dashboard', icon: 'ti-layout-grid', alias: ['/caregiver', '/caregiver/dashboard'] },
        {
          path: ROUTES.CAREGIVER_JOB_BOARD,
          label: isEkycDone ? 'Sàn Nhận Ca Trực' : 'Tất Cả Yêu Cầu Đặt Ca',
          icon: isEkycDone ? 'ti-sparkles' : 'ti-briefcase',
        },
        { path: ROUTES.CAREGIVER_ACTIVE_SHIFT, label: 'Ca Trực Hiện Tại', icon: 'ti-clock-play' },
        { path: ROUTES.CAREGIVER_AVAILABILITY, label: 'Lịch Rảnh Khả Dụng', icon: 'ti-calendar-time' },
      ],
    },
    {
      group: 'HỒ SƠ & THU NHẬP',
      items: [
        { path: ROUTES.CAREGIVER_EKYC, label: 'Xác Thực Danh Tính', icon: 'ti-id' },
        { path: ROUTES.CAREGIVER_SOP, label: 'Đào Tạo & Thi Huy Hiệu', icon: 'ti-school', alias: [ROUTES.CAREGIVER_SOP, ROUTES.CAREGIVER_TRAINING] },
        { path: ROUTES.CAREGIVER_WALLET, label: 'Ví CareGiv & Phí Sàn', icon: 'ti-wallet' },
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
              <Link to={ROUTES.CAREGIVER_DASHBOARD} className="dashboard-brand" onClick={() => setMobileSidebarOpen(false)}>
                <div className="dashboard-brand-icon">
                  <i className="ti ti-nurse"></i>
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
              {!collapsed && <span>Hồ Sơ & Đổi Mật Khẩu</span>}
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
            aria-label="Mở menu tác nghiệp"
          >
            <i className="ti ti-menu-2 fs-5"></i>
          </button>

          <Link
            to={ROUTES.CAREGIVER_DASHBOARD}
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
              placeholder="Tìm kiếm ca trực, lịch hẹn, bệnh nhân..."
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
                  document.documentElement.requestFullscreen().catch(() => { });
                } else {
                  document.exitFullscreen().catch(() => { });
                }
              }}
            >
              <i className="ti ti-arrows-maximize"></i>
            </button>

            <NotificationBell role="CAREGIVER" />

            <div className="vr mx-1" style={{ height: '24px', opacity: 0.2 }}></div>

            {/* Caregiver User Chip (Clicking opens ProfileModal) */}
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
                  {user?.fullName || 'Hộ Lý CareGiv'}
                </div>
                <small
                  className={
                    (user?.caregiverType === "CERTIFIED_CAREGIVER" ||
                      user?.contractType === "PROFESSIONAL" ||
                      (Number(user?.badgeTier) >= 5 && user?.caregiverType !== "STUDENT"))
                      ? "text-info fw-bold"
                      : "text-success fw-bold"
                  }
                  style={{ fontSize: '0.72rem' }}
                >
                  {(user?.caregiverType === "CERTIFIED_CAREGIVER" ||
                    user?.contractType === "PROFESSIONAL" ||
                    (Number(user?.badgeTier) >= 5 && user?.caregiverType !== "STUDENT"))
                    ? 'Hộ Lý Y Dược'
                    : 'Sinh viên Y Dược'}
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

export default CaregiverLayout;
