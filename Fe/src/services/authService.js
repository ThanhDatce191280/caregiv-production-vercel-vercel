/**
 * CareGiv Platform — Auth Service
 * Connects to Spring Boot 3.2 backend auth APIs
 */
import api from '../utils/api';
import { setStoredAuth, clearStoredAuth, getStoredUser, getToken } from '../utils/auth';

export const authService = {
  // Login with email/phone and password
  login: async (credentials) => {
    const payload = {
      email: (credentials.email || credentials.username || '').trim(),
      username: (credentials.username || credentials.email || '').trim(),
      password: credentials.password,
    };
    const res = await api.post('/api/auth/login', payload);
    const token = res?.token || res?.accessToken;
    const user = res?.user || {
      userId: res?.userId,
      id: res?.userId,
      fullName: res?.fullName,
      email: res?.email,
      phoneNumber: res?.phoneNumber,
      role: res?.role,
      avatarUrl: res?.avatarUrl,
      caregiverType: res?.caregiverType,
    };
    if (res?.caregiverType) {
      user.caregiverType = res.caregiverType;
      localStorage.setItem("caregiv_group_type", res.caregiverType);
      if (res?.email) {
        localStorage.setItem(`caregiv_group_type_${res.email.toLowerCase()}`, res.caregiverType);
      }
    }
    if (token) {
      setStoredAuth(token, user);
    }
    return { ...res, token, user };
  },

  // Direct register new customer or caregiver
  register: async (data) => {
    return await api.post('/api/auth/register', data);
  },

  // Check if email already exists in system
  checkEmailExists: async (email) => {
    if (!email || !email.trim()) return false;
    try {
      const res = await api.get(`/api/auth/check-email?email=${encodeURIComponent(email.trim())}`);
      return !!(res?.exists ?? res?.data?.exists);
    } catch {
      return false;
    }
  },

  // Check if phone number already exists in system
  checkPhoneExists: async (phone) => {
    if (!phone || !phone.trim()) return false;
    try {
      const cleanPhone = phone.trim().replace(/\s+/g, '');
      const res = await api.get(`/api/auth/check-phone?phone=${encodeURIComponent(cleanPhone)}`);
      return !!(res?.exists ?? res?.data?.exists);
    } catch {
      return false;
    }
  },

  // Check if CCCD already exists in system (Chống trùng CCCD Hộ lý / Sinh viên)
  checkCccdExists: async (cccd) => {
    if (!cccd || !cccd.trim()) return false;
    try {
      const cleanCccd = cccd.trim();
      const res = await api.get(`/api/auth/check-cccd?cccd=${encodeURIComponent(cleanCccd)}`);
      return !!(res?.exists ?? res?.data?.exists);
    } catch {
      return false;
    }
  },

  // Send OTP for Customer registration (validates email & optional phone uniqueness on backend)
  sendRegisterOtp: async (email, phone = null) => {
    const payload = { email: (email || '').trim() };
    if (phone) {
      payload.phone = phone.trim().replace(/\s+/g, '');
    }
    return await api.post('/api/auth/register/send-otp', payload);
  },

  // Verify OTP and complete Customer registration
  verifyAndRegister: async (data) => {
    return await api.post('/api/auth/register/verify-and-register', data);
  },

  // Send OTP for forgot password
  sendForgotPasswordOtp: async (email) => {
    return await api.post('/api/auth/forgot-password/send-otp', { email });
  },

  // Reset password using OTP
  resetPassword: async (data) => {
    return await api.post('/api/auth/forgot-password/reset', data);
  },

  // Change password for logged-in user
  changePassword: async (data) => {
    return await api.post('/api/auth/change-password', data);
  },

  // Get current logged-in user profile
  getCurrentUser: () => {
    return getStoredUser();
  },

  // Check if authenticated
  isAuthenticated: () => {
    return !!getToken();
  },

  // Logout
  logout: () => {
    clearStoredAuth();
  },
};

export default authService;
