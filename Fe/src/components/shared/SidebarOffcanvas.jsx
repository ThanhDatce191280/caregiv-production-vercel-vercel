// Migrated from: index.html lines 501–595
// HTML->JSX conversion: class -> className, img self-closing, Link for navigation, controlled open/close
import React from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../constants/routes";

export function SidebarOffcanvas({ isOpen, onClose }) {
  return (
    <>
      <div
        className={`offcanvas offcanvas-end sidebar-info bg-f2f3f5 ${isOpen ? "show" : ""}`}
        tabIndex="-1"
        id="offcanvasRight"
        style={{ visibility: isOpen ? "visible" : "hidden" }}
      >
        <div className="offcanvas-header p-0">
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            aria-label="Close"
          >
            <i className="ti ti-x"></i>
          </button>
        </div>
        <div className="offcanvas-body">
          <div className="sidebar-single-item">
            <Link
              to={ROUTES.HOME}
              className="footer-logo d-flex align-items-center text-decoration-none"
              onClick={onClose}
              style={{ gap: "10px" }}
            >
              <div
                className="navbar-logo-circle d-flex align-items-center justify-content-center"
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "1px solid #068075",
                  backgroundColor: "#fff",
                  boxShadow: "0 2px 6px rgba(6, 128, 117, 0.18)",
                  flexShrink: 0,
                }}
              >
                <img
                  src="/assets/images/logo_caregiv.svg"
                  alt="CareGiv logo"
                  style={{
                    width: "85%",
                    height: "85%",
                    objectFit: "contain",
                    display: "block",
                    transform: "scale(1) translateY(3px)",
                  }}
                />
              </div>

              <span
                className="user-select-none logo-brand-text"
                style={{
                  fontFamily:
                    "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
                  fontWeight: 800,
                  fontSize: "28px",
                  letterSpacing: "-0.5px",
                  lineHeight: 1,
                  color: "#1c252e",
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                Care<span style={{ color: "#068075" }}>Giv</span>
              </span>
            </Link>

            <p>
              CareGiv là nền tảng tiên phong kết nối Hộ lý chuyên nghiệp và Sinh
              viên Y Dược đến chăm sóc sinh hoạt & đồng hành cùng người cao tuổi
              trực tiếp tại gia đình.
            </p>
          </div>

          <div className="sidebar-single-item">
            <ul className="p-0 m-0 list-unstyled footer-info">
              <li>
                <div className="d-flex gap-13">
                  <div className="flex-shrink-0 lh-1">
                    <img
                      src="/assets/images/icon-location.svg"
                      alt="icon-location"
                    />
                  </div>
                  <div className="flex-grow-1">
                    <h4>Địa chỉ:</h4>
                    <span>
                      600 Nguyễn Văn Cừ (nối dài), P. An Bình, TP. Cần Thơ
                    </span>
                  </div>
                </div>
              </li>
              <li>
                <div className="d-flex gap-13">
                  <div className="flex-shrink-0 lh-1">
                    <img src="/assets/images/icon-email.svg" alt="icon-email" />
                  </div>
                  <div className="flex-grow-1">
                    <h4>Email:</h4>
                    <a href="mailto:contact@caregiv.vn">
                      caregiv.official@gmail.com
                    </a>
                  </div>
                </div>
              </li>
              <li>
                <div className="d-flex gap-13">
                  <div className="flex-shrink-0 lh-1">
                    <img src="/assets/images/icon-call.svg" alt="icon-call" />
                  </div>
                  <div className="flex-grow-1">
                    <h4>Hotline 24/7:</h4>
                    <a href="tel:19006868">1900 6868</a>
                  </div>
                </div>
              </li>
            </ul>

            <ul className="p-0 mb-0 list-unstyled d-flex align-items-center social-link">
              <li>
                <span>Theo dõi chúng tôi:</span>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="ti ti-brand-facebook"></i>
                </a>
              </li>
              <li>
                <a
                  href="https://www.twitter.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="ti ti-brand-x"></i>
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="ti ti-brand-instagram"></i>
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="ti ti-brand-linkedin"></i>
                </a>
              </li>
            </ul>

            <div className="newsletter-form">
              <h3>Đăng Ký Nhận Bản Tin</h3>

              <form
                className="position-relative z-1"
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  type="email"
                  className="form-control"
                  placeholder="Nhập địa chỉ email của bạn"
                />
                <button
                  type="submit"
                  className="submit-btn position-absolute top-50 end-0 translate-middle-y"
                >
                  <img src="/assets/images/icon-send.svg" alt="icon-send" />
                </button>
              </form>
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

export default SidebarOffcanvas;
