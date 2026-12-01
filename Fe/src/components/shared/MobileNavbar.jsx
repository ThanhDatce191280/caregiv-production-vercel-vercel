import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { getStoredUser, getUserRole, clearStoredAuth } from "../../utils/auth";
import logoCaregiv from "../../assets/images/logo_caregiv.svg";
import toast from "../../utils/toast";

export function MobileNavbar({ isOpen, onClose, onOpenAuth }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getStoredUser();
  const role = getUserRole();

  const handleLinkClick = () => {
    onClose();
  };

  const handleLogout = () => {
    onClose();
    clearStoredAuth();
    toast.success("Đã đăng xuất thành công.", { duration: 1500 });
    navigate("/");
  };

  const handleLoginClick = () => {
    onClose();
    if (onOpenAuth) {
      onOpenAuth("LOGIN");
    }
  };

  const navLinks = [
    { title: "Trang Chủ", route: ROUTES.HOME, icon: "ti-home" },
    { title: "Giới Thiệu", route: ROUTES.ABOUT, icon: "ti-info-circle" },
    { title: "Dịch Vụ Chăm Sóc", route: ROUTES.SERVICES, icon: "ti-heart-handshake" },
    { title: "Bảng Giá Dịch Vụ", route: ROUTES.PRICING, icon: "ti-coin" },
    { title: "Đặt Hộ Lý Tại Gia", route: ROUTES.CUSTOMER_BOOKING, icon: "ti-calendar-plus" },
    { title: "Tin Tức & Cẩm Nang", route: ROUTES.BLOG, icon: "ti-news" },
    { title: "Liên Hệ & Hỗ Trợ", route: ROUTES.CONTACT, icon: "ti-headset" },
  ];

  return (
    <>
      <div
        className={`mobile-navbar offcanvas offcanvas-end border-0 ${isOpen ? "show" : ""}`}
        tabIndex="-1"
        id="offcanvasExample"
        style={{ visibility: isOpen ? "visible" : "hidden" }}
      >
        {/* Header */}
        <div className="offcanvas-header border-bottom">
          <div className="d-flex align-items-center">
            <Link
              to={role === "CAREGIVER" ? ROUTES.CAREGIVER_DASHBOARD : (role === "ADMIN" ? ROUTES.ADMIN_DASHBOARD : ROUTES.HOME)}
              className="logo d-flex align-items-center gap-2 text-decoration-none"
              onClick={handleLinkClick}
            >
              <div
                className="navbar-logo-circle d-flex align-items-center justify-content-center"
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  overflow: "hidden",
                  backgroundColor: "#ffffff",
                  border: "2px solid #068075",
                  boxShadow: "0 2px 6px rgba(6, 128, 117, 0.18)",
                  flexShrink: 0,
                }}
              >
                <img
                  src={logoCaregiv}
                  alt="CareGiv Logo"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    padding: "3px",
                    imageRendering: "-webkit-optimize-contrast",
                    transform: "scale(1.2)",
                  }}
                />
              </div>
              <span
                className="user-select-none logo-brand-text"
                style={{
                  fontFamily:
                    "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
                  fontWeight: 800,
                  fontSize: "22px",
                  letterSpacing: "-0.5px",
                  lineHeight: 1,
                  color: "#1c252e",
                }}
              >
                Care<span style={{ color: "#068075" }}>Giv</span>
              </span>
            </Link>
          </div>

          <button
            type="button"
            className="btn-close opacity-1"
            onClick={onClose}
            aria-label="Đóng"
          >
            <i className="ti ti-x"></i>
          </button>
        </div>

        {/* Body */}
        <div className="offcanvas-body">
          {/* 1. Profile / Auth Action Card */}
          {user ? (
            <div className="p-3 bg-light rounded-4 mb-3 border">
              <div className="d-flex align-items-center gap-2 mb-2">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold overflow-hidden flex-shrink-0"
                  style={{
                    width: "40px",
                    height: "40px",
                    background: role === "ADMIN" ? "#dc2626" : role === "CAREGIVER" ? "#0284c7" : "#068075",
                    fontSize: "15px",
                  }}
                >
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                </div>
                <div className="text-truncate">
                  <div className="fw-bold small text-dark text-truncate">{user.fullName || user.email}</div>
                  <span
                    className={`badge ${role === "ADMIN" ? "bg-danger-subtle text-danger" : role === "CAREGIVER" ? "bg-info-subtle text-info" : "bg-primary-subtle text-primary"}`}
                    style={{ fontSize: "10px" }}
                  >
                    {role === "ADMIN" ? "Quản trị viên" : role === "CAREGIVER" ? "Hộ lý / SV Y Dược" : "Khách hàng"}
                  </span>
                </div>
              </div>

              {/* Direct Role Shortcut */}
              <div className="d-flex gap-2 mt-2">
                <Link
                  to={
                    role === "ADMIN"
                      ? ROUTES.ADMIN_DASHBOARD
                      : role === "CAREGIVER"
                        ? ROUTES.CAREGIVER_DASHBOARD
                        : ROUTES.CUSTOMER_DASHBOARD
                  }
                  className="btn btn-sm btn-primary flex-grow-1 rounded-pill py-1.5 fw-semibold"
                  onClick={handleLinkClick}
                >
                  <i className="ti ti-dashboard me-1"></i> Bàn Làm Việc
                </Link>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1.5"
                  onClick={handleLogout}
                  title="Đăng xuất"
                >
                  <i className="ti ti-logout"></i>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-4 mb-3 border bg-white shadow-sm">
              <div className="small text-muted mb-2">
                <strong className="text-dark d-block mb-1">Chào mừng bạn đến với CareGiv!</strong>
                Nền tảng Hộ lý & Sinh viên Y Dược đồng hành cùng người cao tuổi.
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm w-100 rounded-pill py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5"
                onClick={handleLoginClick}
              >
                <i className="ti ti-login fs-6"></i>
                <span>Đăng Nhập / Đăng Ký</span>
              </button>
            </div>
          )}

          {/* 2. Main Navigation Links */}
          <div className="mb-3">
            <div className="small text-muted fw-bold text-uppercase px-2 mb-2" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>
              Danh Mục Điều Hướng
            </div>
            <div className="d-flex flex-column gap-1">
              {navLinks
                .filter((item) => role !== "CAREGIVER" || item.route !== ROUTES.HOME)
                .map((item) => {
                const isActive = location.pathname === item.route;
                return (
                  <Link
                    key={item.route}
                    to={item.route}
                    className={`mobile-nav-link ${isActive ? "active" : ""}`}
                    onClick={handleLinkClick}
                  >
                    <div className="d-flex align-items-center gap-2 text-truncate">
                      <span className="mobile-nav-icon">
                        <i className={`ti ${item.icon}`}></i>
                      </span>
                      <span className="text-truncate">{item.title}</span>
                    </div>

                    <div className="d-flex align-items-center gap-1.5 flex-shrink-0 ms-2">
                      <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 3. Role-specific Sub Links (if Logged In) */}
          {user && role === "CUSTOMER" && (
            <div className="mb-3 pt-2 border-top">
              <div className="small text-muted fw-bold text-uppercase px-2 mb-2" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>
                Gia Đình
              </div>
              <div className="d-flex flex-column gap-1">
                <Link
                  to={ROUTES.CUSTOMER_SENIORS}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CUSTOMER_SENIORS ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-heart-rate-monitor text-danger"></i></span>
                    <span>Hồ Sơ Người Thân</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CUSTOMER_SESSIONS}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CUSTOMER_SESSIONS ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-clock-play text-info"></i></span>
                    <span>Lịch Sử Ca & Care Log</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CUSTOMER_WALLET}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CUSTOMER_WALLET ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-wallet text-warning"></i></span>
                    <span>Ví Gia Đình & VNPay</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
              </div>
            </div>
          )}

          {user && role === "CAREGIVER" && (
            <div className="mb-3 pt-2 border-top">
              <div className="small text-muted fw-bold text-uppercase px-2 mb-2" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>
                Tác Nghiệp Hộ Lý / Sinh Viên Y Dược
              </div>
              <div className="d-flex flex-column gap-1">
                <Link
                  to={ROUTES.CAREGIVER_DASHBOARD}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_DASHBOARD ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-layout-grid text-primary"></i></span>
                    <span>Bàn Làm Việc</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CAREGIVER_JOB_BOARD}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_JOB_BOARD ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-briefcase text-warning"></i></span>
                    <span>Sàn Nhận Ca</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CAREGIVER_ACTIVE_SHIFT}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_ACTIVE_SHIFT ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-clock-play text-info"></i></span>
                    <span>Ca Trực Hiện Tại</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CAREGIVER_AVAILABILITY}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_AVAILABILITY ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-calendar-time text-secondary"></i></span>
                    <span>Lịch Rảnh Khả Dụng</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CAREGIVER_EKYC}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_EKYC ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-id text-danger"></i></span>
                    <span>Xác Thực Danh Tính & eKYC</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CAREGIVER_SOP}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_SOP ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-school text-info"></i></span>
                    <span>Đào Tạo & Khung Huy Hiệu</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
                <Link
                  to={ROUTES.CAREGIVER_WALLET}
                  className={`mobile-nav-link ${location.pathname === ROUTES.CAREGIVER_WALLET ? "active" : ""}`}
                  onClick={handleLinkClick}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="mobile-nav-icon"><i className="ti ti-wallet text-success"></i></span>
                    <span>Ví CareGiv & Phí Sàn</span>
                  </div>
                  <i className="ti ti-chevron-right fs-6 opacity-75"></i>
                </Link>
              </div>
            </div>
          )}

          {/* 4. Bottom Support Card */}
          <div className="mt-auto pt-3 border-top">
            <div className="p-3 bg-light rounded-4 text-center">
              <div className="d-flex align-items-center justify-content-center gap-2 mb-1">
                <i className="ti ti-phone-call text-primary fs-5"></i>
                <a
                  href="tel:0907966022"
                  className="fw-bold text-dark text-decoration-none"
                  style={{ fontSize: "15px" }}
                >
                  090 796 6022
                </a>
              </div>
              <span className="text-muted d-block small mb-2" style={{ fontSize: "11px" }}>
                Hotline hỗ trợ & trực ca 24/7
              </span>

              {/* Social icons */}
              <div className="d-flex align-items-center justify-content-center gap-3 pt-2 border-top">
                <a
                  href="https://www.facebook.com/share/1EpAJrAd29/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-secondary"
                  title="Facebook"
                  aria-label="Facebook"
                >
                  <i className="ti ti-brand-facebook fs-5"></i>
                </a>
                <a
                  href="https://zalo.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-secondary"
                  title="Zalo"
                  aria-label="Zalo"
                >
                  <i className="ti ti-message-dots fs-5"></i>
                </a>
                <a
                  href="https://instagram.com/caregiv.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-secondary"
                  title="Instagram"
                  aria-label="Instagram"
                >
                  <i className="ti ti-brand-instagram fs-5"></i>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="offcanvas-backdrop fade show" onClick={onClose}></div>
      )}
    </>
  );
}

export default MobileNavbar;
