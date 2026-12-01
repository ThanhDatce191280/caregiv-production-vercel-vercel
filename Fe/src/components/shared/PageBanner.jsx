// Migrated from: about-us.html lines 618–636, services.html lines 618–636, and other inner pages
// HTML->JSX conversion: class -> className, style string to object, Link for Home
import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

export function PageBanner({ title, bgImage = '/assets/images/page-bg1.jpg', breadcrumb }) {
  return (
    <div
      className="page-banner-area bg-img ptb-120 position-relative"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="container mw-1685">
        <div className="page-banner-content text-center">
          <h2 className="main-title mx-auto text-white">{title}</h2>
          <ul className="p-0 m-0 list-unstyled d-flex align-items-center justify-content-center">
            <li>
              <Link to={ROUTES.HOME} className="text-decoration-none">
                Trang Chủ
              </Link>
            </li>
            <li>{breadcrumb || title}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default PageBanner;
