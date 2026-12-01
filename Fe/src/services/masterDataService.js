/**
 * CareGiv Platform — Master Data Service
 * Supports Admin CRUD for Universities, Majors, Skills, and Service Categories
 */
import api from '../utils/api';

export const masterDataService = {
  // Universities
  getUniversities: async () => {
    return await api.get('/api/admin/master-data/universities');
  },
  createUniversity: async (data) => {
    return await api.post('/api/admin/master-data/universities', data);
  },
  updateUniversity: async (id, data) => {
    return await api.put(`/api/admin/master-data/universities/${id}`, data);
  },
  deleteUniversity: async (id) => {
    return await api.delete(`/api/admin/master-data/universities/${id}`);
  },

  // Majors
  getMajors: async () => {
    return await api.get('/api/admin/master-data/majors');
  },
  createMajor: async (data) => {
    return await api.post('/api/admin/master-data/majors', data);
  },
  updateMajor: async (id, data) => {
    return await api.put(`/api/admin/master-data/majors/${id}`, data);
  },
  deleteMajor: async (id) => {
    return await api.delete(`/api/admin/master-data/majors/${id}`);
  },

  // Skills
  getSkills: async () => {
    return await api.get('/api/admin/master-data/skills');
  },
  createSkill: async (data) => {
    return await api.post('/api/admin/master-data/skills', data);
  },
  updateSkill: async (id, data) => {
    return await api.put(`/api/admin/master-data/skills/${id}`, data);
  },
  deleteSkill: async (id) => {
    return await api.delete(`/api/admin/master-data/skills/${id}`);
  },

  // Service Categories
  getServiceCategories: async () => {
    return await api.get('/api/admin/master-data/service-categories');
  },
  createServiceCategory: async (data) => {
    return await api.post('/api/admin/master-data/service-categories', data);
  },
  updateServiceCategory: async (id, data) => {
    return await api.put(`/api/admin/master-data/service-categories/${id}`, data);
  },
  deleteServiceCategory: async (id) => {
    return await api.delete(`/api/admin/master-data/service-categories/${id}`);
  },
  // Blog Categories
  getBlogCategories: async () => {
    return await api.get('/api/admin/master-data/blog-categories');
  },
  createBlogCategory: async (data) => {
    return await api.post('/api/admin/master-data/blog-categories', data);
  },
  updateBlogCategory: async (id, data) => {
    return await api.put(`/api/admin/master-data/blog-categories/${id}`, data);
  },
  deleteBlogCategory: async (id) => {
    return await api.delete(`/api/admin/master-data/blog-categories/${id}`);
  },
};

export default masterDataService;
