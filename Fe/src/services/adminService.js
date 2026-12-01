/**
 * CareGiv Platform — Central Admin Service
 * Bridges Admin Dashboard, Live Map, eKYC Verification, QA Alerts, Disputes, and Vouchers
 */
import api from '../utils/api';

export const adminService = {
  // eKYC Management
  getPendingEkycList: async () => {
    return await api.get('/api/admin/caregivers/pending-ekyc');
  },

  verifyEkyc: async (caregiverId, status, rejectionReason = '') => {
    let url = `/api/admin/caregivers/${caregiverId}/verify-ekyc?status=${status}`;
    if (rejectionReason) {
      url += `&rejection_reason=${encodeURIComponent(rejectionReason)}`;
    }
    return await api.post(url);
  },

  // Dispute Management
  getDisputes: async (page = 0, size = 10) => {
    return await api.get(`/api/admin/disputes?page=${page}&size=${size}`);
  },

  resolveDispute: async (disputeId, { resolution, refundCustomerAmount, resolutionNotes }) => {
    let url = `/api/admin/disputes/${disputeId}/resolve?resolution=${encodeURIComponent(resolution)}&resolution_notes=${encodeURIComponent(resolutionNotes)}`;
    if (refundCustomerAmount !== undefined && refundCustomerAmount !== null) {
      url += `&refund_customer_amount=${refundCustomerAmount}`;
    }
    return await api.post(url);
  },

  // Risk control: Freeze or unfreeze wallet
  toggleFreezeWallet: async (walletId, freeze) => {
    return await api.patch(`/api/admin/wallets/${walletId}/freeze?freeze=${freeze}`);
  },

  // Voucher Management
  getVouchers: async (page = 0, size = 100, keyword = '', isActive = null) => {
    let url = `/api/admin/vouchers?page=${page}&size=${size}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
    if (isActive !== null) url += `&isActive=${isActive}`;
    return await api.get(url);
  },

  createVoucher: async (voucherData) => {
    return await api.post('/api/admin/vouchers', voucherData);
  },

  updateVoucher: async (voucherId, voucherData) => {
    return await api.put(`/api/admin/vouchers/${voucherId}`, voucherData);
  },

  toggleVoucherStatus: async (voucherId) => {
    return await api.patch(`/api/admin/vouchers/${voucherId}/toggle-status`);
  },

  deleteVoucher: async (voucherId) => {
    return await api.delete(`/api/admin/vouchers/${voucherId}`);
  },

  // Operations: Sessions & Live Map
  getSessions: async (page = 0, size = 10, status = '', keyword = '') => {
    let url = `/api/admin/operations/sessions?page=${page}&size=${size}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
    return await api.get(url);
  },

  getLiveMapSessions: async () => {
    return await api.get('/api/admin/operations/live-map');
  },

  getQaAlerts: async () => {
    return await api.get('/api/admin/operations/qa-alerts');
  },

  getOperationsStats: async () => {
    return await api.get('/api/admin/operations/dashboard-stats');
  },

  // System Configurations
  getSystemConfigs: async () => {
    return await api.get('/api/admin/operations/configs');
  },

  updateSystemConfig: async (key, value) => {
    return await api.put(`/api/admin/operations/configs/${key}?value=${encodeURIComponent(value)}`);
  },

  triggerAutoReleaseEscrow: async () => {
    return await api.post('/api/admin/operations/trigger-auto-release-escrow');
  },

  // User Management
  getUsers: async (page = 0, size = 10, keyword = '', status = '', roleCode = '') => {
    let url = `/api/admin/users?page=${page}&size=${size}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;
    if (roleCode) url += `&roleCode=${encodeURIComponent(roleCode)}`;
    return await api.get(url);
  },

  createUser: async (userData) => {
    return await api.post('/api/admin/users', userData);
  },

  updateUserStatus: async (userId, status) => {
    return await api.patch(`/api/admin/users/${userId}/status?status=${encodeURIComponent(status)}`);
  },

  getUserStats: async () => {
    return await api.get('/api/admin/users/stats');
  },
};

export default adminService;
