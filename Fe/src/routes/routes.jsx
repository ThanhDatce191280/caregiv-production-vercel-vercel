import React from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';

function WalletRedirect() {
  const location = useLocation();
  return <Navigate to={`${ROUTES.CUSTOMER_WALLET}${location.search}`} replace />;
}
import MainLayout from '../layouts/MainLayout.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import CaregiverLayout from '../layouts/CaregiverLayout.jsx';
import AdvisorLayout from '../layouts/AdvisorLayout.jsx';
import Home from '../pages/Home/Home.jsx';
import About from '../pages/About/About.jsx';
import Services from '../pages/Services/Services.jsx';
import Pricing from '../pages/Pricing/Pricing.jsx';
import Team from '../pages/Team/Team.jsx';
import Testimonials from '../pages/Testimonials/Testimonials.jsx';
import Causes from '../pages/Causes/Causes.jsx';
import Blog from '../pages/Blog/Blog.jsx';
import SingleBlog from '../pages/SingleBlog/SingleBlog.jsx';
import Contact from '../pages/Contact/Contact.jsx';

// Customer Portal Pages
import CustomerDashboard from '../pages/Customer/CustomerDashboard.jsx';
import SeniorManagement from '../pages/Customer/SeniorManagement.jsx';
import CareBooking from '../pages/Customer/CareBooking.jsx';
import CareSessions from '../pages/Customer/CareSessions.jsx';
import CustomerWallet from '../pages/Customer/CustomerWallet.jsx';

// Caregiver Portal Pages
import CaregiverDashboard from '../pages/Caregiver/CaregiverDashboard.jsx';
import CaregiverEkyc from '../pages/Caregiver/CaregiverEkyc.jsx';
import CaregiverSopTest from '../pages/Caregiver/CaregiverSopTest.jsx';
import CaregiverAvailability from '../pages/Caregiver/CaregiverAvailability.jsx';
import CaregiverJobBoard from '../pages/Caregiver/CaregiverJobBoard.jsx';
import CaregiverActiveShift from '../pages/Caregiver/CaregiverActiveShift.jsx';
import CaregiverWallet from '../pages/Caregiver/CaregiverWallet.jsx';

// Admin Portal Pages
import AdminDashboard from '../pages/Admin/AdminDashboard.jsx';
import AdminLiveMap from '../pages/Admin/AdminLiveMap.jsx';
import AdminQaAlerts from '../pages/Admin/AdminQaAlerts.jsx';
import AdminEkycApprovals from '../pages/Admin/AdminEkycApprovals.jsx';
import AdminVouchers from '../pages/Admin/AdminVouchers.jsx';
import AdminDisputes from '../pages/Admin/AdminDisputes.jsx';
import AdminSystemConfigs from '../pages/Admin/AdminSystemConfigs.jsx';
import AdminUsers from '../pages/Admin/AdminUsers.jsx';
import AdminTraining from '../pages/Admin/AdminTraining.jsx';
import AdminBadges from '../pages/Admin/AdminBadges.jsx';
import AdminBlogs from '../pages/Admin/AdminBlogs.jsx';
import AdminMasterData from '../pages/Admin/AdminMasterData.jsx';
import AdminCommerce from '../pages/Admin/AdminCommerce.jsx';

// Advisor Portal Pages
import AdvisorApprovals from '../pages/Advisor/AdvisorApprovals.jsx';

import { ROUTES } from '../constants/routes.js';
import ProtectedRoute from '../components/shared/ProtectedRoute.jsx';

export const router = createBrowserRouter([
  // 1. Public & Customer Routes (MainLayout with Landing Header & Footer)
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: ROUTES.ABOUT.replace(/^\//, ''),
        element: <About />,
      },
      {
        path: ROUTES.SERVICES.replace(/^\//, ''),
        element: <Services />,
      },
      {
        path: ROUTES.PRICING.replace(/^\//, ''),
        element: <Pricing />,
      },
      {
        path: ROUTES.TEAM.replace(/^\//, ''),
        element: <Team />,
      },
      {
        path: ROUTES.TESTIMONIALS.replace(/^\//, ''),
        element: <Testimonials />,
      },
      {
        path: ROUTES.CAUSES.replace(/^\//, ''),
        element: <Causes />,
      },
      {
        path: ROUTES.BLOG.replace(/^\//, ''),
        element: <Blog />,
      },
      {
        path: ROUTES.SINGLE_BLOG.replace(/^\//, ''),
        element: <SingleBlog />,
      },
      {
        path: ROUTES.CONTACT.replace(/^\//, ''),
        element: <Contact />,
      },

      // Customer Portal (CUSTOMER & ADMIN)
      {
        path: 'customer',
        element: <Navigate to={ROUTES.CUSTOMER_DASHBOARD} replace />,
      },
      {
        path: ROUTES.CUSTOMER_DASHBOARD.replace(/^\//, ''),
        element: (
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
            <CustomerDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.CUSTOMER_SENIORS.replace(/^\//, ''),
        element: (
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
            <SeniorManagement />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.CUSTOMER_BOOKING.replace(/^\//, ''),
        element: (
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
            <CareBooking />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.CUSTOMER_SESSIONS.replace(/^\//, ''),
        element: (
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
            <CareSessions />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.CUSTOMER_WALLET.replace(/^\//, ''),
        element: (
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
            <CustomerWallet />
          </ProtectedRoute>
        ),
      },
      {
        path: 'wallet',
        element: <WalletRedirect />,
      },
    ],
  },

  // 2. Caregiver Portal (Modern CaregiverLayout matching reference mockup)
  {
    path: '/caregiver',
    element: (
      <ProtectedRoute allowedRoles={['CAREGIVER', 'ADMIN']}>
        <CaregiverLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <CaregiverDashboard />,
      },
      {
        path: 'dashboard',
        element: <CaregiverDashboard />,
      },
      {
        path: 'ekyc',
        element: <CaregiverEkyc />,
      },
      {
        path: 'sop-test',
        element: <CaregiverSopTest />,
      },
      {
        path: 'training',
        element: <CaregiverSopTest />,
      },
      {
        path: 'availability',
        element: <CaregiverAvailability />,
      },
      {
        path: 'job-board',
        element: <CaregiverJobBoard />,
      },
      {
        path: 'shift',
        element: <CaregiverActiveShift />,
      },
      {
        path: 'wallet',
        element: <CaregiverWallet />,
      },
    ],
  },

  // 3. Admin Portal (Modern AdminLayout matching reference mockup)
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'ADVISOR']}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <AdminDashboard />,
      },
      {
        path: 'dashboard',
        element: <AdminDashboard />,
      },
      {
        path: 'live-map',
        element: <AdminLiveMap />,
      },
      {
        path: 'qa-alerts',
        element: <AdminQaAlerts />,
      },
      {
        path: 'ekyc-approvals',
        element: <AdminEkycApprovals />,
      },
      {
        path: 'vouchers',
        element: <AdminVouchers />,
      },
      {
        path: 'disputes',
        element: <AdminDisputes />,
      },
      {
        path: 'training',
        element: <AdminTraining />,
      },
      {
        path: 'badges',
        element: <AdminBadges />,
      },
      {
        path: 'blogs',
        element: <AdminBlogs />,
      },
      {
        path: 'master-data',
        element: <AdminMasterData />,
      },
      {
        path: 'system-configs',
        element: <AdminSystemConfigs />,
      },
      {
        path: 'users',
        element: <AdminUsers />,
      },
      {
        path: 'commerce',
        element: <AdminCommerce />,
      },
    ],
  },

  // 4. Advisor Portal (Ban Cố Vấn Chuyên Môn - Role: ADVISOR & ADMIN)
  {
    path: '/advisor',
    element: (
      <ProtectedRoute allowedRoles={['ADVISOR', 'ADMIN']}>
        <AdvisorLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to={ROUTES.ADVISOR_APPROVALS} replace />,
      },
      {
        path: 'dashboard',
        element: <Navigate to={ROUTES.ADVISOR_APPROVALS} replace />,
      },
      {
        path: 'approvals',
        element: <AdvisorApprovals />,
      },
      {
        path: 'badges',
        element: <AdminBadges />,
      },
      {
        path: 'training',
        element: <AdminTraining />,
      },
    ],
  },

  // Fallback Catch-all
  {
    path: '*',
    element: <Navigate to={ROUTES.HOME} replace />,
  },
]);

export default router;
