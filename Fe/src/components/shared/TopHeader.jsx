import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { getStoredUser, getUserRole, clearStoredAuth } from "../../utils/auth";
import toast from "../../utils/toast";
import { FacebookIcon, ZaloIcon, InstagramIcon } from "./SocialIcons";

export function TopHeader() {
  const [user, setUser] = useState(getStoredUser());
  const role = getUserRole();
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthChange = () => {
      setUser(getStoredUser());
    };
    window.addEventListener("caregiv_auth_change", handleAuthChange);
    return () =>
      window.removeEventListener("caregiv_auth_change", handleAuthChange);
  }, []);

  const handleLogout = () => {
    clearStoredAuth();
    toast.success("Đã đăng xuất thành công.", { duration: 1500 });
    navigate(ROUTES.HOME);
  };

  const getPortalLink = () => {
    if (role === "ADMIN") return ROUTES.ADMIN_DASHBOARD;
    if (role === "CAREGIVER") return ROUTES.CAREGIVER_DASHBOARD;
    return ROUTES.CUSTOMER_DASHBOARD;
  };

  const getRoleLabel = () => {
    if (role === "ADMIN") return "Quản trị viên";
    if (role === "CAREGIVER") {
      const isCertified =
        user?.caregiverType === "CERTIFIED_CAREGIVER" ||
        user?.contractType === "PROFESSIONAL" ||
        (Number(user?.badgeTier) >= 5 && user?.caregiverType !== "STUDENT");
      return isCertified ? "Hộ Lý Y Dược" : "Sinh viên Y Dược";
    }
    return "Khách hàng";
  };

  return (
    <div className="header-area bg-eef2da py-1.5 border-bottom">
      <div className="container mw-1685">
        <div className="row align-items-center gy-2">
          {/* Phía bên trái: Địa chỉ & Giờ làm việc chuẩn style như ảnh mẫu */}
          <div className="col-lg-7 col-md-6 d-none d-sm-block">
            <div className="d-flex align-items-center flex-wrap gap-3 small text-dark">
              {/* Địa chỉ */}
              <div className="d-flex align-items-center gap-1.5">
                <img
                  src="/assets/images/icon-location.svg"
                  alt="icon-location"
                  style={{
                    width: "16px",
                    height: "18px",
                    objectFit: "contain",
                    marginRight: "5px",
                  }}
                  className="flex-shrink-0"
                />
                <span>
                  <strong>Địa chỉ:</strong> 600 Nguyễn Văn Cừ (nối dài), P. An
                  Bình, TP. Cần Thơ
                </span>
              </div>

              {/* Dấu gạch phân cách */}
              <span
                className="text-muted d-none d-xl-inline"
                style={{ opacity: 0.4 }}
              >
                |
              </span>

              {/* Giờ làm việc */}
              <div className="d-none d-xl-flex align-items-center gap-1.5">
                <img
                  src="/assets/images/icon-clock.svg"
                  alt="icon-clock"
                  style={{
                    width: "16px",
                    height: "16px",
                    objectFit: "contain",
                    marginRight: "5px",
                  }}
                  className="flex-shrink-0"
                />
                <span>
                  <strong>Giờ phục vụ:</strong> Thứ 2 - CN (24/7)
                </span>
              </div>
            </div>
          </div>

          {/* Phía bên phải: Số điện thoại Hotline & Icon Social (Facebook, Zalo, Instagram) */}
          <div className="col-lg-5 col-md-6 col-12">
            <div className="d-flex align-items-center justify-content-center justify-content-md-end flex-wrap gap-3 small">
              {/* Số điện thoại */}
              <div className="d-flex align-items-center gap-1.5">
                <img
                  src="/assets/images/icon-call.svg"
                  alt="icon-call"
                  style={{
                    width: "15px",
                    height: "15px",
                    objectFit: "contain",
                    marginRight: "5px",
                  }}
                  className="flex-shrink-0"
                />
                <span className="text-muted d-none d-sm-inline me-1">
                  Hotline:{" "}
                </span>
                <a
                  href="tel:0907966022"
                  className="fw-bold text-dark text-decoration-none hover-primary"
                >
                  090 796 6022
                </a>
              </div>

              {/* Dấu phân cách */}
              <span className="text-muted" style={{ opacity: 0.4 }}>
                |
              </span>

              {/* Icon Social chuẩn: Facebook, Zalo, Instagram (không viền tròn đen, màu sắc chuẩn thương hiệu) */}
              <div className="d-flex align-items-center gap-2">
                <a
                  href="https://www.facebook.com/share/1EpAJrAd29/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="top-header-social-btn"
                  title="Facebook"
                  aria-label="Facebook"
                >
                  <FacebookIcon size={24} />
                </a>

                <a
                  href="https://zalo.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="top-header-social-btn"
                  title="Zalo"
                  aria-label="Zalo"
                >
                  <ZaloIcon size={24} />
                </a>

                <a
                  href="https://instagram.com/caregiv.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="top-header-social-btn"
                  title="Instagram"
                  aria-label="Instagram"
                >
                  <InstagramIcon size={24} />
                </a>
              </div>

              {/* Thông tin user khi đã đăng nhập */}
              {user && (
                <>
                  <span
                    className="text-muted d-none d-md-inline"
                    style={{ opacity: 0.4 }}
                  >
                    |
                  </span>
                  <div className="d-flex align-items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger py-0 px-1.5 rounded"
                      style={{ fontSize: "11px" }}
                      onClick={handleLogout}
                    >
                      Đăng xuất
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TopHeader;
