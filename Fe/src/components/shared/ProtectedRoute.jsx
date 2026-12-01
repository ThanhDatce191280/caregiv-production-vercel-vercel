import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated, getUserRole } from '../../utils/auth';
import { ROUTES } from '../../constants/routes';
import toast from '../../utils/toast';

/**
 * ProtectedRoute component for RBAC
 * @param {Array<string>} allowedRoles e.g. ['CUSTOMER'], ['CAREGIVER'], ['ADMIN']
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const location = useLocation();
  const authenticated = isAuthenticated();
  const role = getUserRole();

  if (!authenticated) {
    toast.error('Vui lòng đăng nhập để tiếp tục truy cập.', { duration: 1500 });
    return <Navigate to={ROUTES.HOME} state={{ from: location, openLogin: true }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasRole = allowedRoles.includes(role);
    if (!hasRole) {
      toast.warning('Bạn không có quyền truy cập trang này.', { duration: 1500 });

      // Redirect to user's authorized home dashboard
      if (role === 'ADMIN') {
        return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
      } else if (role === 'CAREGIVER') {
        return <Navigate to={ROUTES.CAREGIVER_DASHBOARD} replace />;
      } else if (role === 'ADVISOR') {
        return <Navigate to={ROUTES.ADVISOR_APPROVALS} replace />;
      } else {
        return <Navigate to={ROUTES.CUSTOMER_DASHBOARD} replace />;
      }
    }
  }

  return children;
}

export default ProtectedRoute;
