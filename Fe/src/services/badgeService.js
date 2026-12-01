import { api } from '../utils/api';

export const badgeService = {
  // Lấy toàn bộ danh sách 7 huy hiệu hoặc theo nhánh (STUDENT / PROFESSIONAL)
  getAllBadges: async (track = '') => {
    const url = track ? `/api/admin/badges?track=${encodeURIComponent(track)}` : '/api/admin/badges';
    return await api.get(url);
  },

  // Chi tiết huy hiệu
  getBadgeById: async (id) => {
    return await api.get(`/api/admin/badges/${id}`);
  },

  // Tạo mới huy hiệu
  createBadge: async (badgeData) => {
    return await api.post('/api/admin/badges', badgeData);
  },

  // Cập nhật thông số huy hiệu (phí sàn %, số ca tối thiểu, rating, v.v.)
  updateBadge: async (id, badgeData) => {
    return await api.put(`/api/admin/badges/${id}`, badgeData);
  },

  // Xoá / vô hiệu hoá
  deleteBadge: async (id) => {
    return await api.delete(`/api/admin/badges/${id}`);
  },

  // Gán huy hiệu thủ công cho Hộ lý / Sinh viên
  assignBadge: async (caregiverId, badgeId, notes = '') => {
    return await api.post('/api/admin/badges/assign', {
      caregiverId,
      badgeId,
      notes,
    });
  },
};

