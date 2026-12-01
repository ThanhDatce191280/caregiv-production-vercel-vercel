// Migrated from: index.html lines 1664–1775
// HTML->JSX conversion: class -> className, for -> htmlFor, img and input self-closing, Link for navigation
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

export function Footer() {
  return (
    <div className="footer-area bg-secondary ptb-120">
      <div className="container mw-1685">
        <div className="row g-4" data-cues="slideInUp" data-duration="900">
          <div className="col-lg-3 col-sm-6">
            <div className="footer-single-widget">
              <Link to={ROUTES.HOME} className="logo d-inline-block">
                <img src="/assets/images/white-logo.svg" alt="white-logo" />
              </Link>

              <ul className="p-0 m-0 list-unstyled info-list">
                <li className="d-flex">
                  <div className="flex-shrink-0">
                    <i className="ti ti-map-pin-filled"></i>
                  </div>
                  <div className="flex-grow-1">
                    <h6>Địa Chỉ</h6>
                    <p>600 Nguyễn Văn Cừ (nối dài), P. An Bình, TP. Cần Thơ</p>
                  </div>
                </li>
                <li className="d-flex">
                  <div className="flex-shrink-0">
                    <i className="ti ti-mail-filled"></i>
                  </div>
                  <div className="flex-grow-1">
                    <h6>Email Hỗ Trợ</h6>
                    <a href="mailto:caregiv.official@gmail.com">caregiv.official@gmail.com</a>
                  </div>
                </li>
                <li className="d-flex">
                  <div className="flex-shrink-0">
                    <i className="ti ti-phone-filled"></i>
                  </div>
                  <div className="flex-grow-1">
                    <h6>Hotline 24/7</h6>
                    <a href="tel:090 796 6022">090 796 6022</a>
                  </div>
                </li>
              </ul>
            </div>
          </div>
          <div className="col-lg-3 col-sm-6">
            <div className="footer-single-widget">
              <h3>Liên Kết Nhanh</h3>

              <ul className="import-link p-0 m-0 list-unstyled">
                <li>
                  <Link to={ROUTES.ABOUT}>Về CareGiv Việt Nam</Link>
                </li>
                <li>
                  <Link to={ROUTES.SERVICES}>Dịch Vụ Chăm Sóc Tại Gia</Link>
                </li>
                <li>
                  <Link to={ROUTES.PRICING}>Bảng Giá Dịch Vụ</Link>
                </li>
                <li>
                  <Link to={ROUTES.CUSTOMER_BOOKING}>Đặt Ca Trực Hộ Lý</Link>
                </li>
                <li>
                  <Link to={ROUTES.CONTACT}>Liên Hệ & Trợ Giúp</Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="col-lg-3 col-sm-6">
            <div className="footer-single-widget">
              <h3>Dịch Vụ Cốt Lõi</h3>

              <ul className="import-link p-0 m-0 list-unstyled">
                <li>
                  <Link to={ROUTES.SERVICES}>Chăm sóc Đồng hành / Bầu bạn (4h)</Link>
                </li>
                <li>
                  <Link to={ROUTES.SERVICES}>Chăm sóc Sinh hoạt Toàn diện (4h)</Link>
                </li>
                <li>
                  <Link to={ROUTES.CUSTOMER_SENIORS}>Hồ sơ Y tế & Đơn thuốc OCR</Link>
                </li>
                <li>
                  <Link to={ROUTES.CUSTOMER_SESSIONS}>Nhật ký Care Log & Sinh hiệu</Link>
                </li>
                <li>
                  <Link to={ROUTES.CAREGIVER_EKYC}>Đăng ký Hộ lý / SV Y Dược</Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="col-lg-3 col-sm-6">
            <div className="footer-single-widget newsletter-form">
              <h3>Cẩm Nang & Ưu Đãi</h3>

              <p>Đăng ký nhận cẩm nang chăm sóc sức khỏe người cao tuổi tại gia và mã giảm giá định kỳ từ CareGiv</p>

              <form className="position-relative z-1 mb-3" onSubmit={(e) => e.preventDefault()}>
                <input type="email" className="form-control" placeholder="Nhập địa chỉ email của bạn" />
                <button type="submit" className="submit-btn position-absolute top-50 end-0 translate-middle-y">
                  <img src="/assets/images/icon-send.svg" alt="icon-send" />
                </button>
              </form>

              <div className="form-check">
                <input className="form-check-input" type="checkbox" value="" id="checkDefault" defaultChecked />
                <label className="form-check-label" htmlFor="checkDefault">
                  Tôi đồng ý với <Link to={ROUTES.CONTACT}>Điều khoản & Chính sách bảo mật</Link>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Footer;
