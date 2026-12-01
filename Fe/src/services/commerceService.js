/**
 * CareGiv Commerce & Affiliate Service
 * B2B Urgent Supplies Local Dispatch & Periodic E-commerce Combos
 */
import api from '../utils/api';

export const commerceService = {
  // === 1. CAREGIVER & CUSTOMER: URGENT MEDICAL DISPATCH (GP 1) ===
  getUrgentProducts: async (category) => {
    const params = category && category !== 'ALL' ? `?category=${encodeURIComponent(category)}` : '';
    return await api.get(`/api/commerce/urgent-products${params}`);
  },

  proposeUrgentSupplies: async (sessionId, data) => {
    return await api.post(`/api/sessions/${sessionId}/urgent-propose`, data);
  },

  confirmAndPayOrder: async (proposalId, data = {}) => {
    return await api.post(`/api/commerce/orders/${proposalId}/pay`, data);
  },

  completeUrgentDelivery: async (sessionId, proposalId, proofImageUrl) => {
    const params = proofImageUrl ? `?receivedProofImageUrl=${encodeURIComponent(proofImageUrl)}` : '';
    return await api.post(`/api/sessions/${sessionId}/consumables/${proposalId}/complete${params}`);
  },

  // === 2. CAREGIVER & CUSTOMER: AFFILIATE PERIODIC COMBOS (GP 3) ===
  getAffiliateCombos: async (platform) => {
    const params = platform && platform !== 'ALL' ? `?platform=${encodeURIComponent(platform)}` : '';
    return await api.get(`/api/commerce/affiliate-combos${params}`);
  },

  proposeAffiliateCombo: async (sessionId, data) => {
    return await api.post(`/api/sessions/${sessionId}/affiliate-propose`, data);
  },

  getSeniorAffiliateProposals: async (seniorId) => {
    return await api.get(`/api/customer/seniors/${seniorId}/affiliate-proposals`);
  },

  getSessionProposals: async (sessionId) => {
    return await api.get(`/api/sessions/${sessionId}/proposals`);
  },

  recordAffiliateClick: async (data) => {
    return await api.post('/api/commerce/affiliate-clicks', data);
  },

  // === 3. ADMIN COMMERCE MANAGEMENT ===
  adminGetPartners: async () => {
    return await api.get('/api/admin/commerce/partners');
  },

  adminCreatePartner: async (data) => {
    return await api.post('/api/admin/commerce/partners', data);
  },

  adminUpdatePartner: async (partnerId, data) => {
    return await api.put(`/api/admin/commerce/partners/${partnerId}`, data);
  },

  adminGetUrgentProducts: async () => {
    return await api.get('/api/admin/commerce/urgent-products');
  },

  adminCreateUrgentProduct: async (data) => {
    return await api.post('/api/admin/commerce/urgent-products', data);
  },

  adminUpdateUrgentProduct: async (productId, data) => {
    return await api.put(`/api/admin/commerce/urgent-products/${productId}`, data);
  },

  adminGetAffiliateCombos: async () => {
    return await api.get('/api/admin/commerce/affiliate-combos');
  },

  adminCreateAffiliateCombo: async (data) => {
    return await api.post('/api/admin/commerce/affiliate-combos', data);
  },

  adminUpdateAffiliateCombo: async (comboId, data) => {
    return await api.put(`/api/admin/commerce/affiliate-combos/${comboId}`, data);
  },

  adminToggleAffiliateCombo: async (comboId) => {
    return await api.delete(`/api/admin/commerce/affiliate-combos/${comboId}`);
  },

  adminGetProposals: async (type, status) => {
    const params = new URLSearchParams();
    if (type && type !== 'ALL') params.append('type', type);
    if (status && status !== 'ALL') params.append('status', status);
    const query = params.toString() ? `?${params.toString()}` : '';
    return await api.get(`/api/admin/commerce/proposals${query}`);
  },

  adminGetAnalytics: async () => {
    return await api.get('/api/admin/commerce/analytics');
  },

  adminExportReconciliationUrl: () => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
    return `${baseUrl}/api/admin/commerce/reconciliation/export`;
  },
};

export default commerceService;
