import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { getUserRole } from "../../utils/auth";

export function PortalNav({ role }) {
  const location = useLocation();
  const currentPath = location.pathname;
  const userRole = role || getUserRole();

  if (userRole === "CUSTOMER") {
    const navItems = [
      {
        path: ROUTES.CUSTOMER_DASHBOARD,
        label: "Bàn làm việc Gia đình",
        icon: "ti-layout-dashboard",
      },
      {
        path: ROUTES.CUSTOMER_SENIORS,
        label: "Hồ sơ Người cao tuổi",
        icon: "ti-users",
      },
      {
        path: ROUTES.CUSTOMER_BOOKING,
        label: "Đặt Hộ lý Mới",
        icon: "ti-calendar-plus",
      },
      {
        path: ROUTES.CUSTOMER_SESSIONS,
        label: "Nhật ký & Ca trực",
        icon: "ti-notes",
      },
      {
        path: ROUTES.CUSTOMER_WALLET,
        label: "Ví Gia đình (VNPay)",
        icon: "ti-wallet",
      },
    ];

    return (
      <div className="bg-white border-bottom shadow-sm mb-4">
        <div className="container mw-1685">
          <div className="d-flex overflow-auto gap-2 py-2">
            {navItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`btn btn-sm d-flex align-items-center gap-2 text-nowrap rounded-pill px-3 py-2 fw-semibold ${
                    isActive ? "btn-primary" : "btn-outline-secondary border-0"
                  }`}
                >
                  <i className={`ti ${item.icon}`}></i>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (userRole === "CAREGIVER") {
    return null;
  }

  if (userRole === "ADMIN") {
    const navItems = [
      {
        path: ROUTES.ADMIN_DASHBOARD,
        label: "Tổng quan Điều hành",
        icon: "ti-chart-bar",
      },
      {
        path: ROUTES.ADMIN_LIVE_MAP,
        label: "Bản đồ Giám sát",
        icon: "ti-map-2",
      },
      {
        path: ROUTES.ADMIN_QA_ALERTS,
        label: "Cảnh báo Bất thường",
        icon: "ti-bell-ringing",
      },
      {
        path: ROUTES.ADMIN_EKYC,
        label: "Duyệt eKYC Hộ lý",
        icon: "ti-user-check",
      },
      {
        path: ROUTES.ADMIN_VOUCHERS,
        label: "Quản lý Voucher",
        icon: "ti-ticket",
      },
      {
        path: ROUTES.ADMIN_DISPUTES,
        label: "Xử lý Khiếu nại",
        icon: "ti-scale",
      },
      {
        path: ROUTES.ADMIN_CONFIGS,
        label: "Cấu hình & Giải ngân",
        icon: "ti-settings",
      },
      {
        path: ROUTES.ADMIN_USERS,
        label: "Quản lý Tài khoản",
        icon: "ti-users-group",
      },
    ];

    return (
      <div className="bg-dark text-white border-bottom mb-4">
        <div className="container mw-1685">
          <div className="d-flex overflow-auto gap-2 py-2">
            {navItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`btn btn-sm d-flex align-items-center gap-2 text-nowrap rounded-pill px-3 py-2 fw-semibold ${
                    isActive
                      ? "btn-warning text-dark"
                      : "btn-outline-light border-0"
                  }`}
                >
                  <i className={`ti ${item.icon}`}></i>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default PortalNav;
