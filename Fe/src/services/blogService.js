/**
 * CareGiv Platform — Blog Service
 * Handles public blog reading and Admin Blog Management (CRUD)
 */
import api from '../utils/api';

export const blogService = {
  // Public blog endpoints
  getPublicBlogs: async (page = 0, size = 10, category = '', keyword = '') => {
    let url = `/api/blogs?page=${page}&size=${size}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
    return await api.get(url);
  },

  getBlogBySlug: async (slug) => {
    return await api.get(`/api/blogs/${encodeURIComponent(slug)}`);
  },

  getCategories: async () => {
    return await api.get('/api/blogs/categories');
  },

  // Admin blog endpoints
  adminGetBlogs: async (page = 0, size = 10, keyword = '', category = '', published = null) => {
    let url = `/api/admin/blogs?page=${page}&size=${size}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
    if (published !== null) url += `&published=${published}`;
    return await api.get(url);
  },

  adminGetBlogById: async (id) => {
    return await api.get(`/api/admin/blogs/${id}`);
  },

  adminCreateBlog: async (blogData) => {
    return await api.post('/api/admin/blogs', blogData);
  },

  adminUpdateBlog: async (id, blogData) => {
    return await api.put(`/api/admin/blogs/${id}`, blogData);
  },

  adminDeleteBlog: async (id) => {
    return await api.delete(`/api/admin/blogs/${id}`);
  },

  // Admin category endpoints
  adminGetCategories: async () => {
    return await api.get('/api/admin/blogs/categories');
  },

  adminCreateCategory: async (data) => {
    return await api.post('/api/admin/blogs/categories', data);
  },

  adminUpdateCategory: async (id, data) => {
    return await api.put(`/api/admin/blogs/categories/${id}`, data);
  },

  adminDeleteCategory: async (id) => {
    return await api.delete(`/api/admin/blogs/categories/${id}`);
  },
};

export default blogService;
