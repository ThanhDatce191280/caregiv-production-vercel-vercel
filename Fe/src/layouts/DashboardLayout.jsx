import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import { getStoredUser, getUserRole } from '../utils/auth';
import { authService } from '../services/authService';
import toast from '../utils/toast';
import NotificationBell from '../components/shared/NotificationBell';
import '../styles/dashboard-layout.css';

export function DashboardLayout({ role }) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const user = getStoredUser();
  const activeRole = role || getUserRole() || 'ADMIN';

  const handleLogout = () => {
    authService.logout();
    toast.success('Đã đăng xuất thành công.', { duration: 1500 });
    navigate(ROUTES.HOME);
  };

  const adminMenu = [
    {
      group: 'ĐIỀU HÀNH CHÍNH',
      items: [
        { path: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard', icon: 'ti-layout-grid', alias: ['/admin', '/admin/dashboard'] },
        { path: ROUTES.ADMIN_LIVE_MAP, label: 'Bản đồ Giám sát Live', icon: 'ti-map-pin-2' },
        { path: ROUTES.ADMIN_QA_ALERTS, label: 'Cảnh báo Bất thường', icon: 'ti-alert-circle' },
        { path: ROUTES.ADMIN_EKYC, label: 'Duyệt eKYC Hộ lý', icon: 'ti-id', badge: '05' },
        { path: ROUTES.ADMIN_VOUCHERS, label: 'Quản lý Voucher', icon: 'ti-ticket' },
        { path: ROUTES.ADMIN_DISPUTES, label: 'Xử lý Khiếu nại', icon: 'ti-scale', badge: '02' },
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

  const caregiverMenu = [
    {
      group: 'TÁC NGHIỆP HỘ LÝ',
      items: [
        { path: ROUTES.CAREGIVER_DASHBOARD, label: 'Dashboard', icon: 'ti-layout-grid', alias: ['/caregiver', '/caregiver/dashboard'] },
        { path: ROUTES.CAREGIVER_JOB_BOARD, label: 'Tất Cả Yêu Cầu Đặt Ca', icon: 'ti-briefcase', badge: 'HOT' },
        { path: ROUTES.CAREGIVER_ACTIVE_SHIFT, label: 'Ca Trực Hiện Tại', icon: 'ti-clock-play' },
        { path: ROUTES.CAREGIVER_AVAILABILITY, label: 'Lịch Rảnh Khả Dụng', icon: 'ti-calendar-time' },
      ],
    },
    {
      group: 'HỒ SƠ & THU NHẬP',
      items: [
        { path: ROUTES.CAREGIVER_EKYC, label: 'Hồ Sơ eKYC & Kỹ Năng', icon: 'ti-id' },
        { path: ROUTES.CAREGIVER_SOP, label: 'Thi Chuẩn SOP', icon: 'ti-certificate' },
        { path: ROUTES.CAREGIVER_WALLET, label: 'Ví Thu Nhập & Rút Tiền', icon: 'ti-wallet' },
      ],
    },
  ];

  const menuSections = activeRole === 'CAREGIVER' ? caregiverMenu : adminMenu;

  return (
    <div className="dashboard-wrapper">
      {/* 1. Dark Left Sidebar */}
      <aside className={`dashboard-sidebar ${collapsed ? 'collapsed' : ''}`}>
        {/* Brand Header */}
        <div className="dashboard-sidebar-header">
          <Link to={ROUTES.HOME} className="dashboard-brand">
            <div className="dashboard-brand-icon">
              <i className="ti ti-heart-handshake"></i>
            </div>
            {!collapsed && (
              <span className="dashboard-brand-text">
                Care<span className="dashboard-brand-accent">Giv</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            className="dashboard-toggle-btn"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            <i className={`ti ${collapsed ? 'ti-layout-sidebar-left-expand' : 'ti-menu-2'}`}></i>
          </button>
        </div>

        {/* Sidebar Nav Items */}
        <div className="dashboard-sidebar-body">
          {menuSections.map((section, sIdx) => (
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
        </div>

        {/* Sidebar Footer */}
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

      {/* 2. Main Content Canvas */}
      <div className="dashboard-main">
        {/* Top Header */}
        <header className="dashboard-header">
          {/* Search Box */}
          <div className="dashboard-search-box">
            <i className="ti ti-search"></i>
            <input
              type="text"
              placeholder={
                activeRole === 'CAREGIVER'
                  ? 'Tìm kiếm ca trực, lịch hẹn, bệnh nhân...'
                  : 'Tìm kiếm mã ca trực, người dùng, hồ sơ eKYC...'
              }
            />
          </div>

          {/* Action Icons & User Chip */}
          <div className="dashboard-header-actions">
            <button
              type="button"
              className="dashboard-icon-btn"
              title="Đổi ngôn ngữ"
              onClick={() => toast.info('Hệ thống hiện đang hỗ trợ Tiếng Việt (Mặc định)', { duration: 1500 })}
            >
              <span style={{ fontSize: '13px', fontWeight: 700 }}>VI</span>
            </button>

            <button
              type="button"
              className="dashboard-icon-btn"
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

            <NotificationBell role={activeRole} />

            <div className="vr mx-1" style={{ height: '24px', opacity: 0.2 }}></div>

            {/* User Chip */}
            <div className="dashboard-user-chip" onClick={() => navigate(activeRole === 'CAREGIVER' ? ROUTES.CAREGIVER_EKYC : ROUTES.ADMIN_CONFIGS)}>
              <div className="dashboard-user-avatar">
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="d-none d-md-block text-start lh-1">
                <div className="fw-bold text-dark" style={{ fontSize: '0.85rem' }}>
                  {user?.fullName || (activeRole === 'ADMIN' ? 'Quản Trị Viên' : 'Hộ Lý CareGiv')}
                </div>
                <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {activeRole === 'ADMIN' ? 'Administrator' : 'Verified Caregiver'}
                </small>
              </div>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
