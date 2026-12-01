import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Preloader from '../components/shared/Preloader';
import TopHeader from '../components/shared/TopHeader';
import Navbar from '../components/shared/Navbar';
import MobileNavbar from '../components/shared/MobileNavbar';
import SidebarOffcanvas from '../components/shared/SidebarOffcanvas';
import SearchModal from '../components/shared/SearchModal';
import Footer from '../components/shared/Footer';
import CopyRight from '../components/shared/CopyRight';
import BackToTop from '../components/shared/BackToTop';
import SettingsDrawer from '../components/shared/SettingsDrawer';
import ToastContainer from '../components/shared/ToastContainer';
import AuthModal from '../components/shared/AuthModal';
import ScrollToTop from '../components/shared/ScrollToTop';
import MascotAssistant from '../components/shared/MascotAssistant';
import { ROUTES } from '../constants/routes';
import { useScrollCue } from '../hooks/useScrollCue';

export function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authView, setAuthView] = useState('LOGIN');

  const location = useLocation();
  const isHome = location.pathname === ROUTES.HOME;

  useScrollCue([location.pathname]);

  const handleOpenAuth = (view = 'LOGIN') => {
    setAuthView(view);
    setAuthOpen(true);
  };

  return (
    <>
      <ScrollToTop />
      <Preloader />
      <AuthModal
        isOpen={authOpen}
        initialView={authView}
        onClose={() => setAuthOpen(false)}
      />

      <TopHeader onOpenAuth={handleOpenAuth} />
      <Navbar
        onOpenMobile={() => setMobileOpen(true)}
        onOpenSidebar={() => setSidebarOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAuth={handleOpenAuth}
      />

      <MobileNavbar isOpen={mobileOpen} onClose={() => setMobileOpen(false)} onOpenAuth={handleOpenAuth} />
      <SidebarOffcanvas isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} onOpenAuth={handleOpenAuth} />
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      <Outlet context={{ onOpenAuth: handleOpenAuth }} />

      <Footer />
      <CopyRight />
      <BackToTop />
      {/* Tạm thời ẩn Bé Gấu Mascot theo yêu cầu người dùng, bật lại khi có yêu cầu */}
      {/* <MascotAssistant /> */}
      <SettingsDrawer />
    </>
  );
}

export default MainLayout;
