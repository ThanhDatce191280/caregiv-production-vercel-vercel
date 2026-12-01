/**
 * CareGiv Platform — Senior Management & Medical Vault Service
 */
import api from '../utils/api';

const normalizeSeniorPayload = (data) => {
  let mobility = (data.mobilityStatus || data.mobilityLevel || 'INDEPENDENT').toUpperCase();
  if (mobility.includes('BED') || mobility.includes('LIET')) {
    mobility = 'BEDRIDDEN';
  } else if (mobility.includes('ASSIST') || mobility.includes('WALK') || mobility.includes('AID') || mobility.includes('DIU')) {
    mobility = 'ASSISTED';
  } else {
    mobility = 'INDEPENDENT';
  }

  let medCondStr = "";
  if (typeof data.medicalConditions === "string") {
    medCondStr = data.medicalConditions.trim();
  } else if (Array.isArray(data.medicalConditions)) {
    medCondStr = data.medicalConditions.filter(Boolean).join(", ");
  } else if (typeof data.medical_conditions === "string") {
    medCondStr = data.medical_conditions.trim();
  }

  return {
    ...data,
    yearOfBirth: parseInt(data.yearOfBirth || data.birthYear || '1950', 10),
    addressFull: data.addressFull || data.address,
    addressLatitude: data.addressLatitude || data.latitude || 10.776889,
    addressLongitude: data.addressLongitude || data.longitude || 106.700806,
    mobilityStatus: mobility,
    emergencyContactPhone: data.emergencyContactPhone || data.phone || '0901234567',
    heightCm: data.heightCm !== '' && data.heightCm != null ? parseFloat(data.heightCm) : null,
    weightKg: data.weightKg !== '' && data.weightKg != null ? parseFloat(data.weightKg) : null,
    avatarUrl: data.avatarUrl || null,
    medicalConditions: medCondStr,
    allergies: Array.isArray(data.allergies)
      ? data.allergies
      : (data.allergies ? String(data.allergies).split(/[,;]/).map(s => s.trim()).filter(Boolean) : []),
    conditionIds: Array.isArray(data.conditionIds) ? data.conditionIds : [],
  };
};

export const normalizeSeniorResponse = (s) => {
  if (!s || typeof s !== 'object') return s;
  const birthYear = s.yearOfBirth || s.birthYear || 1950;
  return {
    ...s,
    birthYear: Number(birthYear),
    yearOfBirth: Number(birthYear),
    address: s.address || s.addressFull || '',
    addressFull: s.addressFull || s.address || '',
    latitude: s.latitude != null ? Number(s.latitude) : (s.addressLatitude != null ? Number(s.addressLatitude) : 10.776889),
    longitude: s.longitude != null ? Number(s.longitude) : (s.addressLongitude != null ? Number(s.addressLongitude) : 106.700806),
    addressLatitude: s.addressLatitude != null ? Number(s.addressLatitude) : (s.latitude != null ? Number(s.latitude) : 10.776889),
    addressLongitude: s.addressLongitude != null ? Number(s.addressLongitude) : (s.longitude != null ? Number(s.longitude) : 106.700806),
    heightCm: s.heightCm != null && s.heightCm !== '' ? Number(s.heightCm) : '',
    weightKg: s.weightKg != null && s.weightKg !== '' ? Number(s.weightKg) : '',
    avatarUrl: s.avatarUrl || '',
    medicalConditions: s.medicalConditions || s.medical_conditions || '',
  };
};

export const seniorService = {
  // Get all accessible seniors for logged in user
  getAllSeniors: async () => {
    const list = await api.get('/api/seniors');
    return Array.isArray(list) ? list.map(normalizeSeniorResponse) : [];
  },

  // Get senior profile by ID
  getSeniorById: async (seniorId) => {
    const s = await api.get(`/api/seniors/${seniorId}`);
    return normalizeSeniorResponse(s);
  },

  // Address suggestions with backend proxy + OSM + Vietnam catalog fallback
  getAddressSuggestions: async (query) => {
    const q = (query || '').trim();
    return await api.get(`/api/lookup/address-suggestions?q=${encodeURIComponent(q)}`);
  },

  // Create new senior profile
  createSenior: async (data) => {
    const payload = normalizeSeniorPayload(data);
    return await api.post('/api/seniors', payload);
  },

  // Update existing senior profile
  updateSenior: async (seniorId, data) => {
    const payload = normalizeSeniorPayload(data);
    return await api.put(`/api/seniors/${seniorId}`, payload);
  },

  // Delete / deactivate senior profile
  deleteSenior: async (seniorId) => {
    return await api.delete(`/api/seniors/${seniorId}`);
  },

  // OCR Scan Prescription image (multipart/form-data)
  ocrScanPrescription: async (seniorId, file) => {
    const formData = new FormData();
    formData.append('prescription_file', file);
    return await api.upload(`/api/seniors/${seniorId}/medical-vault/ocr-scan`, formData);
  },

  // Get Medical Vault & prescriptions
  getMedicalVault: async (seniorId) => {
    return await api.get(`/api/seniors/${seniorId}/medical-vault`);
  },

  // Add medication schedule
  addMedication: async (seniorId, data) => {
    return await api.post(`/api/seniors/${seniorId}/medications`, data);
  },

  // Get medication schedules
  getMedications: async (seniorId) => {
    return await api.get(`/api/seniors/${seniorId}/medications`);
  },

  // Delete medication schedule
  deleteMedication: async (seniorId, medicationId) => {
    return await api.delete(`/api/seniors/${seniorId}/medications/${medicationId}`);
  },

  // Add family member permission (RBAC)
  addFamilyPermission: async (seniorId, data) => {
    return await api.post(`/api/seniors/${seniorId}/permissions`, data);
  },

  // Get family member permissions
  getFamilyPermissions: async (seniorId) => {
    return await api.get(`/api/seniors/${seniorId}/permissions`);
  },

  // Remove family member permission
  removeFamilyPermission: async (seniorId, userId) => {
    return await api.delete(`/api/seniors/${seniorId}/permissions/${userId}`);
  },
};

export default seniorService;
