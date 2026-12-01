// Migrated from: index.html lines 1777–1806
// HTML->JSX conversion: class -> className, standard rel for target="_blank", Link for policy
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

export function CopyRight() {
  return (
    <div className="copy-right-area">
      <div className="container mw-1685">
        <div className="d-flex flex-wrap gap-10 justify-content-center justify-content-lg-between align-items-center">
          <p className="mb-0">
            © {new Date().getFullYear()} <strong>CareGiv Việt Nam</strong> — Nền tảng Hộ lý & Đồng hành Chăm sóc Người cao tuổi tại tư gia.
          </p>
          <ul className="p-0 m-0 list-unstyled d-flex align-items-center social-link">
            <li>
              <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">
                <i className="ti ti-brand-facebook-filled"></i>
              </a>
            </li>
            <li>
              <a href="https://www.x.com/" target="_blank" rel="noopener noreferrer">
                <i className="ti ti-brand-x"></i>
              </a>
            </li>
            <li>
              <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">
                <i className="ti ti-brand-instagram"></i>
              </a>
            </li>
          </ul>
          <div className="d-flex flex-wrap gap-5 policy">
            <Link to={ROUTES.CONTACT} className="text-decoration-none">
              Chính Sách Bảo Mật
            </Link>
            <Link to={ROUTES.CONTACT} className="text-decoration-none">
              Điều Khoản Sử Dụng
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CopyRight;
