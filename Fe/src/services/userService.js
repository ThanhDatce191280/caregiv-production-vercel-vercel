/**
 * CareGiv Platform — User Profile & Account Management Service
 * Supports all 3 roles: CUSTOMER, CAREGIVER, ADMIN
 */
import api from '../utils/api';
import { getStoredUser, setStoredAuth, getToken } from '../utils/auth';

export const userService = {
  // Get current user profile details
  getProfile: async () => {
    return await api.get('/api/users/me');
  },

  // Update full name, phone number, avatar URL
  updateProfile: async (data) => {
    const res = await api.put('/api/users/me', data);
    // Update local storage user details
    const currentUser = getStoredUser() || {};
    const updatedUser = {
      ...currentUser,
      fullName: res.fullName || data.fullName || currentUser.fullName,
      phoneNumber: res.phone || data.phone || currentUser.phoneNumber,
      avatarUrl: res.avatarUrl || data.avatarUrl || currentUser.avatarUrl,
    };
    const token = getToken();
    if (token) {
      setStoredAuth(token, updatedUser);
    }
    return res;
  },

  // Change password for logged-in user
  changePassword: async ({ currentPassword, newPassword }) => {
    return await api.patch('/api/users/me/change-password', {
      currentPassword,
      newPassword,
    });
  },
};

export default userService;
