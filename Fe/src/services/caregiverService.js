/**
 * CareGiv Platform — Caregiver & eKYC Service
 */
import api from '../utils/api';

export const caregiverService = {
  // Get current caregiver profile
  getMyProfile: async () => {
    return await api.get('/api/caregivers/profile/me');
  },

  // Submit eKYC with binary image files (multipart/form-data)
  submitEkyc: async (data) => {
    let formData;
    if (data instanceof FormData) {
      formData = data;
    } else {
      formData = new FormData();
      if (data.idCardNumber) formData.append('id_card_number', data.idCardNumber);
      if (data.universityId) formData.append('university_id', data.universityId);
      if (data.majorId) formData.append('major_id', data.majorId);
      if (data.academicYear) formData.append('academic_year', data.academicYear);
      if (data.voiceAccent) formData.append('voice_accent', data.voiceAccent);
      if (data.bio) formData.append('bio', data.bio);
      if (data.frontIdFile) formData.append('front_id_file', data.frontIdFile);
      if (data.backIdFile) formData.append('back_id_file', data.backIdFile);
      if (data.studentCardFile) formData.append('student_card_file', data.studentCardFile);
      if (data.hospitalOrFacility) formData.append('hospital_or_facility', data.hospitalOrFacility);
      if (data.skillIds && Array.isArray(data.skillIds)) {
        data.skillIds.forEach((id) => formData.append('skill_ids', id));
      }
    }

    return await api.upload('/api/caregivers/ekyc-submit', formData);
  },

  // Submit SOP test score
  submitSopTest: async (score) => {
    return await api.post(`/api/caregivers/sop-test/submit?score=${score}`);
  },

  // Add availability shift
  addAvailability: async (dayOfWeek, shiftType) => {
    return await api.post(`/api/caregivers/availabilities?day_of_week=${dayOfWeek}&shift_type=${encodeURIComponent(shiftType)}`);
  },

  // Get registered availability shifts
  getAvailabilities: async () => {
    return await api.get('/api/caregivers/availabilities');
  },

  // Get specific caregiver availabilities
  getCaregiverAvailabilities: async (caregiverId) => {
    return await api.get(`/api/caregivers/${caregiverId}/availabilities`);
  },

  // Get caregiver reviews
  getCaregiverReviews: async (caregiverId) => {
    return await api.get(`/api/caregivers/${caregiverId}/reviews`);
  },

  // Toggle caregiver availability by Admin
  toggleAvailability: async (caregiverId, isAvailable) => {
    const query = isAvailable !== undefined ? `?is_available=${isAvailable}` : '';
    return await api.post(`/api/admin/caregivers/${caregiverId}/toggle-availability${query}`);
  },

  // Get list of verified caregivers for matching
  getVerifiedCaregivers: async () => {
    return await api.get('/api/caregivers/verified');
  },

  // Request schedule change for booked shift to Admin
  requestScheduleChange: async (payload) => {
    return await api.post('/api/caregivers/schedule-change-request', payload);
  },
};

export default caregiverService;
