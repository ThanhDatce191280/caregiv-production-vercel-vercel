import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useStickyHeader } from "../../hooks/useStickyHeader";
import {
  getStoredUser,
  getUserRole,
  clearStoredAuth,
  getToken,
  setStoredAuth,
} from "../../utils/auth";
import { api } from "../../utils/api";
import ProfileModal from "./ProfileModal";
import toast from "../../utils/toast";
import logoCaregiv from "../../assets/images/logo_caregiv.svg";
import { NotificationBell } from "./NotificationBell";

export function Navbar({
  onOpenMobile,
  onOpenSidebar,
  onOpenSearch,
  onOpenAuth,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;
  const isHome = currentPath === ROUTES.HOME;

  const isStickyHeader = useStickyHeader(120, 50, currentPath);
  // Khi ở trang Home: nếu đang ở đỉnh trang (chưa cuộn quá 80px), tuyệt đối không gán class sticky / bóng mờ
  const isSticky = isHome
    ? isStickyHeader &&
    typeof window !== "undefined" &&
    (window.scrollY || document.documentElement?.scrollTop || 0) > 80
    : isStickyHeader;

  const [activeDropdown, setActiveDropdown] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser());
  const role = getUserRole();

  useEffect(() => {
    const syncProfile = async () => {
      try {
        const token = getToken();
        if (token) {
          const profile = await api.get("/api/users/me").catch(() => null);
          if (profile) {
            const stored = getStoredUser() || {};
            const merged = {
              ...stored,
              ...profile,
              avatarUrl: profile.avatarUrl || stored.avatarUrl,
            };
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
    window.addEventListener("caregiv_auth_change", handleAuthChange);
    return () =>
      window.removeEventListener("caregiv_auth_change", handleAuthChange);
  }, []);

  const toggleDropdown = (name) => {
    setActiveDropdown((prev) => (prev === name ? null : name));
  };

  const isAbout = currentPath === ROUTES.ABOUT;
  const isServices =
    currentPath === ROUTES.SERVICES || currentPath === ROUTES.PRICING;

  return (
    <>
      <ProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
      <nav
        className={`navbar navbar-expand-lg ${isHome ? "navbar-home" : ""} ${isSticky ? "sticky" : ""} ${!isHome ? "position-sticky top-0" : ""}`}
        id="navbar"
      >
        <div className="container mw-1685">
          <div className="d-flex align-items-center">
            <Link
              className="navbar-brand d-flex align-items-center gap-2.5"
              to={role === "CAREGIVER" ? ROUTES.CAREGIVER_DASHBOARD : (role === "ADMIN" ? ROUTES.ADMIN_DASHBOARD : ROUTES.HOME)}
            >
              <div
                className="navbar-logo-circle d-flex align-items-center justify-content-center"
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "1px solid #068075",
                  boxShadow: "0 2px 6px rgba(6, 128, 117, 0.18)",
                  flexShrink: 0,
                }}
              >
                <img
                  src={logoCaregiv}
                  alt="CareGiv Logo"
                  style={{
                    width: "80%",
                    height: "80%",
                    objectFit: "contain",
                    imageRendering: "-webkit-optimize-contrast",
                    transform: "scale(1) translateY(2px)",
                  }}
                />
              </div>
              <span
                className="user-select-none logo-brand-text ms-1"
                style={{
                  fontFamily:
                    "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
                  fontWeight: 800,
                  fontSize: "28px",
                  letterSpacing: "-0.5px",
                  lineHeight: 1,
                  color: "#1c252e",
                }}
              >
                Care<span style={{ color: "#068075" }}>Giv</span>
              </span>
            </Link>
          </div>

          <div className="collapse navbar-collapse" id="navbarSupportedContent">
            <ul className="navbar-nav m-auto">
              {/* Trang chủ - Hidden for CAREGIVER (Hộ lý có không gian làm việc Dashboard riêng) */}
              {role !== "CAREGIVER" && (
                <li className="nav-item">
                  <Link
                    className={`nav-link ${isHome ? "active" : ""}`}
                    to={ROUTES.HOME}
                  >
                    Trang Chủ
                  </Link>
                </li>
              )}

              {/* 1. Unauthenticated or Public Users */}
              {!user && (
                <>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${isAbout ? "active" : ""}`}
                      to={ROUTES.ABOUT}
                    >
                      Giới Thiệu
                    </Link>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.PRICING ? "active" : ""}`}
                      to={ROUTES.PRICING}
                    >
                      Bảng Giá
                    </Link>
                  </li>

                  <li className="nav-item">
                    <button
                      className={`nav-link bg-transparent border-0 ${currentPath === ROUTES.CUSTOMER_BOOKING ? "active fw-bold" : ""}`}
                      onClick={() => onOpenAuth && onOpenAuth("LOGIN")}
                    >
                      <i className="ti ti-calendar-plus me-1"></i> Đặt Hộ Lý
                    </button>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.BLOG ? "active" : ""}`}
                      to={ROUTES.BLOG}
                    >
                      Tin Tức
                    </Link>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CONTACT ? "active" : ""}`}
                      to={ROUTES.CONTACT}
                    >
                      Liên Hệ & Hỗ Trợ
                    </Link>
                  </li>
                </>
              )}

              {/* 2. CUSTOMER Role Navigation */}
              {user && role === "CUSTOMER" && (
                <>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${isAbout ? "active" : ""}`}
                      to={ROUTES.ABOUT}
                    >
                      Giới Thiệu
                    </Link>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.PRICING ? "active" : ""}`}
                      to={ROUTES.PRICING}
                    >
                      Bảng Giá
                    </Link>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CUSTOMER_BOOKING ? "active fw-bold" : ""}`}
                      to={ROUTES.CUSTOMER_BOOKING}
                    >
                      <i className="ti ti-calendar-plus me-1"></i> Đặt Hộ Lý
                    </Link>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.BLOG ? "active" : ""}`}
                      to={ROUTES.BLOG}
                    >
                      Tin Tức
                    </Link>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CONTACT ? "active" : ""}`}
                      to={ROUTES.CONTACT}
                    >
                      Liên Hệ & Hỗ Trợ
                    </Link>
                  </li>
                </>
              )}

              {/* 3. CAREGIVER Role Navigation */}
              {user && role === "CAREGIVER" && (
                <>
                  <li className="nav-item">
                    <Link
                      className={`nav-link fw-bold text-primary ${currentPath === ROUTES.CAREGIVER_DASHBOARD ? "active" : ""}`}
                      to={ROUTES.CAREGIVER_DASHBOARD}
                    >
                      <i className="ti ti-dashboard me-1"></i> Bàn Làm Việc
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CAREGIVER_JOB_BOARD ? "active" : ""}`}
                      to={ROUTES.CAREGIVER_JOB_BOARD}
                    >
                      <i className="ti ti-briefcase me-1 text-warning"></i> Sàn Nhận Ca
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CAREGIVER_ACTIVE_SHIFT ? "active" : ""}`}
                      to={ROUTES.CAREGIVER_ACTIVE_SHIFT}
                    >
                      <i className="ti ti-clock-play me-1 text-info"></i> Ca Trực Hiện Tại
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CAREGIVER_AVAILABILITY ? "active" : ""}`}
                      to={ROUTES.CAREGIVER_AVAILABILITY}
                    >
                      <i className="ti ti-calendar-time me-1"></i> Lịch Rảnh
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.CAREGIVER_WALLET ? "active" : ""}`}
                      to={ROUTES.CAREGIVER_WALLET}
                    >
                      <i className="ti ti-wallet me-1 text-success"></i> Ví Thu Nhập
                    </Link>
                  </li>
                </>
              )}

              {/* 4. ADMIN Role Navigation */}
              {user && role === "ADMIN" && (
                <>
                  <li className="nav-item">
                    <Link
                      className={`nav-link fw-bold text-danger ${currentPath === ROUTES.ADMIN_DASHBOARD ? "active" : ""}`}
                      to={ROUTES.ADMIN_DASHBOARD}
                    >
                      <i className="ti ti-shield-lock me-1"></i> Bàn Quản Trị
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.ADMIN_LIVE_MAP ? "active" : ""}`}
                      to={ROUTES.ADMIN_LIVE_MAP}
                    >
                      <i className="ti ti-map-pin-2 me-1 text-primary"></i> Bản Đồ Live
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.ADMIN_QA_ALERTS ? "active" : ""}`}
                      to={ROUTES.ADMIN_QA_ALERTS}
                    >
                      <i className="ti ti-alert-circle me-1 text-warning"></i> Cảnh Báo
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.ADMIN_EKYC ? "active" : ""}`}
                      to={ROUTES.ADMIN_EKYC}
                    >
                      <i className="ti ti-id me-1 text-info"></i> Duyệt eKYC
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.ADMIN_DISPUTES ? "active" : ""}`}
                      to={ROUTES.ADMIN_DISPUTES}
                    >
                      <i className="ti ti-scale me-1 text-danger"></i> Khiếu Nại
                    </Link>
                  </li>
                </>
              )}

              {/* 5. ADVISOR Role Navigation */}
              {user && role === "ADVISOR" && (
                <>
                  <li className="nav-item">
                    <Link
                      className={`nav-link fw-bold text-info ${currentPath === ROUTES.ADVISOR_APPROVALS ? "active" : ""}`}
                      to={ROUTES.ADVISOR_APPROVALS}
                    >
                      <i className="ti ti-certificate me-1"></i> Duyệt Bằng Cấp & Huy Hiệu
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.ADMIN_BADGES ? "active" : ""}`}
                      to={ROUTES.ADMIN_BADGES}
                    >
                      <i className="ti ti-medal me-1 text-warning"></i> Khung Huy Hiệu
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${currentPath === ROUTES.ADMIN_TRAINING ? "active" : ""}`}
                      to={ROUTES.ADMIN_TRAINING}
                    >
                      <i className="ti ti-school me-1 text-primary"></i> Tiêu Chuẩn SOP
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="others-options d-flex align-items-center">
            <div className="gap-20 d-flex align-items-center">
              {user ? (
                <div className="d-flex align-items-center gap-2">
                  <NotificationBell role={role} />

                  <div className="dropdown">
                    <button
                      className="btn btn-sm bg-white border rounded-pill px-2 py-1 d-flex align-items-center gap-2 shadow-sm"
                      type="button"
                      onClick={() => toggleDropdown("userMenu")}
                      style={{ borderColor: "#e2e8f0" }}
                    >
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold overflow-hidden position-relative flex-shrink-0"
                        style={{
                          width: "32px",
                          height: "32px",
                          background:
                            role === "ADMIN"
                              ? "#dc2626"
                              : role === "ADVISOR"          // nhánh Advisor
                                ? "#0284c7"
                                : role === "CAREGIVER"      // nhánh Caregiver của bạn
                                  ? user?.caregiverType === "CERTIFIED_CAREGIVER" ||
                                    user?.badgeTier >= 5 ||
                                    user?.contractType === "PROFESSIONAL"
                                    ? "#0d9488"
                                    : "#0284c7"
                                  : "#068075",
                          fontSize: "13px",
                        }}
                      >
                        <span style={{ userSelect: "none" }}>
                          {user.fullName
                            ? user.fullName.charAt(0).toUpperCase()
                            : "U"}
                        </span>
                        {user.avatarUrl && (
                          <img
                            src={user.avatarUrl}
                            alt={user.fullName}
                            className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
                            style={{ filter: "none" }}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </div>
                      <div className="text-start d-none d-md-block lh-1 pe-1">
                        <div
                          className="fw-bold text-dark small"
                          style={{ fontSize: "13px" }}
                        >
                          {user.fullName || user.email}
                        </div>
                        <div className="mt-1">
                          <span
                            className={`badge rounded-pill ${role === "ADMIN"
                              ? "bg-danger-subtle text-danger"
                              : role === "ADVISOR"
                                ? "bg-info-subtle text-info"
                                : role === "CAREGIVER"
                                  ? user?.caregiverType === "CERTIFIED_CAREGIVER" ||
                                    user?.badgeTier >= 5 ||
                                    user?.contractType === "PROFESSIONAL"
                                    ? "bg-success-subtle text-success border border-success-subtle"
                                    : "bg-info-subtle text-info border border-info-subtle"
                                  : "bg-primary-subtle text-primary"
                              }`}
                            style={{
                              fontSize: "10px",
                              padding: "2px 8px",
                              fontWeight: 600,
                            }}
                          >
                            {role === "ADMIN"
                              ? "Quản trị viên"
                              : role === "ADVISOR"
                                ? "Ban Cố Vấn Y Dược"
                                : role === "CAREGIVER"
                                  ? user?.caregiverType === "CERTIFIED_CAREGIVER" ||
                                    user?.badgeTier >= 5 ||
                                    user?.contractType === "PROFESSIONAL"
                                    ? "Hộ Lý Y Dược"
                                    : "Sinh viên Y Dược"
                                  : "Khách hàng"}

                          </span>
                        </div>
                      </div>
                      <i className="ti ti-chevron-down text-muted small ms-1"></i>
                    </button>
                    <ul
                      className={`dropdown-menu dropdown-menu-end shadow-sm ${activeDropdown === "userMenu" ? "show" : ""}`}
                    >
                      <li>
                        <span className="dropdown-item-text small text-muted">
                          Vai trò:{" "}
                          <strong className="text-primary">
                            {role === "ADMIN"
                              ? "Quản trị viên"
                              : role === "ADVISOR"
                                ? "Ban Cố Vấn Y Dược"
                                : role === "CAREGIVER"
                                  ? user?.caregiverType === "CERTIFIED_CAREGIVER" ||
                                    user?.badgeTier >= 5 ||
                                    user?.contractType === "PROFESSIONAL"
                                    ? "Hộ Lý Y Dược"
                                    : "Sinh viên Y Dược"
                                  : "Khách hàng"}

                          </strong>
                        </span>
                      </li>
                      <li>
                        <hr className="dropdown-divider" />
                      </li>

                      {role === "ADMIN" && (
                        <>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.ADMIN_DASHBOARD}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-dashboard me-2 text-danger"></i>{" "}
                              Tổng quan Quản trị
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.ADMIN_LIVE_MAP}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-map-pin me-2 text-primary"></i>{" "}
                              Bản đồ trực tuyến
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.ADMIN_EKYC}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-id me-2 text-warning"></i>{" "}
                              Duyệt hồ sơ eKYC
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.ADMIN_DISPUTES}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-scale me-2 text-danger"></i>{" "}
                              Xử lý khiếu nại
                            </Link>
                          </li>
                        </>
                      )}

                      {role === "ADVISOR" && (
                        <>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.ADVISOR_APPROVALS}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-certificate me-2 text-info"></i>{" "}
                              Duyệt Bằng Cấp & Cấp Huy Hiệu
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.ADMIN_BADGES}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-medal me-2 text-warning"></i>{" "}
                              Khung 7 Cấp Huy Hiệu
                            </Link>
                          </li>
                        </>
                      )}

                      {role === "CAREGIVER" && (
                        <>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CAREGIVER_DASHBOARD}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-dashboard me-2 text-info"></i>{" "}
                              Bàn làm việc Hộ lý
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CAREGIVER_JOB_BOARD}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-briefcase me-2 text-primary"></i>{" "}
                              Tất Cả Yêu Cầu Đặt Ca
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CAREGIVER_WALLET}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-wallet me-2 text-success"></i>{" "}
                              Ví thu nhập Hộ lý
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CAREGIVER_EKYC}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-file-certificate me-2 text-secondary"></i>{" "}
                              Xác thực eKYC
                            </Link>
                          </li>
                        </>
                      )}

                      {role === "CUSTOMER" && (
                        <>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CUSTOMER_DASHBOARD}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-dashboard me-2 text-primary"></i>{" "}
                              Bàn điều hành Gia đình
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CUSTOMER_SENIORS}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-heart-rate-monitor me-2 text-danger"></i>{" "}
                              Hồ sơ Người cao tuổi
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CUSTOMER_BOOKING}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-calendar-plus me-2 text-success"></i>{" "}
                              Đặt ca trực mới
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CUSTOMER_SESSIONS}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-clock-play me-2 text-info"></i>{" "}
                              Lịch sử ca & Care Log
                            </Link>
                          </li>
                          <li>
                            <Link
                              className="dropdown-item small"
                              to={ROUTES.CUSTOMER_WALLET}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <i className="ti ti-wallet me-2 text-warning"></i>{" "}
                              Ví gia đình & VNPay
                            </Link>
                          </li>
                        </>
                      )}

                      <li>
                        <hr className="dropdown-divider" />
                      </li>
                      <li>
                        <button
                          className="dropdown-item small"
                          onClick={() => {
                            setActiveDropdown(null);
                            setProfileOpen(true);
                          }}
                        >
                          <i className="ti ti-user-cog me-2 text-primary"></i>{" "}
                          Hồ sơ & Đổi mật khẩu
                        </button>
                      </li>
                      <li>
                        <button
                          className="dropdown-item small text-danger"
                          onClick={() => {
                            setActiveDropdown(null);
                            clearStoredAuth();
                            toast.success("Đã đăng xuất thành công.", {
                              duration: 1500,
                            });
                            navigate("/");
                          }}
                        >
                          <i className="ti ti-logout me-2"></i> Đăng xuất
                        </button>
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                <button
                  className="bg-transparent border-0 p-0 ms-2"
                  type="button"
                  onClick={() => onOpenAuth && onOpenAuth("LOGIN")}
                  aria-label="User"
                  title="Đăng nhập / Đăng ký"
                >
                  <img src="/assets/images/icon-user.svg" alt="icon-user" />
                </button>
              )}

              <button
                className="bg-transparent border-0 p-0 ms-2 d-none d-md-inline-block"
                type="button"
                onClick={onOpenSidebar}
                aria-label="Open Sidebar"
              >
                <img src="/assets/images/icon-grid.svg" alt="icon-grid" />
              </button>
              <button
                className="bg-transparent border-0 p-0 ms-2 d-none d-md-inline-block"
                type="button"
                onClick={onOpenSearch}
                aria-label="Search"
                title="Tìm kiếm thông minh (Ctrl+K)"
              >
                <img src="/assets/images/icon-search2.svg" alt="icon-search2" />
              </button>
            </div>

            <button
              className="navbar-toggler nav-mobile-btn border-0 ms-2 d-lg-none"
              type="button"
              onClick={onOpenMobile}
              aria-label="Toggle navigation"
            >
              <span className="burger-menu">
                <span className="top-bar"></span>
                <span className="middle-bar"></span>
                <span className="bottom-bar"></span>
              </span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}

export default Navbar;
