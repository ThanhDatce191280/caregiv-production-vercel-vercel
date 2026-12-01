/**
 * CareGiv Platform — Public Lookup Data Service
 * Universities, Majors, Skills, Medical Conditions, Service Categories
 */
import api from '../utils/api';

export const lookupService = {
  getUniversities: async () => {
    return await api.get('/api/lookup/universities');
  },

  getMajors: async () => {
    return await api.get('/api/lookup/majors');
  },

  getSkills: async () => {
    return await api.get('/api/lookup/skills');
  },

  getMedicalConditions: async () => {
    return await api.get('/api/lookup/medical-conditions');
  },

  getServiceCategories: async () => {
    return await api.get('/api/lookup/service-categories');
  },

  getAddressSuggestions: async (q) => {
    return await api.get(`/api/lookup/address-suggestions?q=${encodeURIComponent(q || '')}`);
  },
};

export default lookupService;
