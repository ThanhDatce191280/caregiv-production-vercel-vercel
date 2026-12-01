import { api } from '../utils/api';

export const ekycService = {
  // 1. Khởi tạo phiên eKYC
  initSession: async (role = 'CUSTOMER') => {
    return await api.post(`/api/ekyc/sessions/init?role=${encodeURIComponent(role)}`);
  },

  // 2. Upload CCCD 2 mặt (OCR & MRZ ICAO 9303)
  uploadIdCard: async (sessionId, frontFile, backFile, clientOcrData = null) => {
    const formData = new FormData();
    const frontName = frontFile.name || 'front.jpg';
    const backName = backFile.name || 'back.jpg';
    formData.append('frontImage', frontFile, frontName);
    formData.append('backImage', backFile, backName);
    if (clientOcrData) {
      const jsonStr = typeof clientOcrData === 'string' ? clientOcrData : JSON.stringify(clientOcrData);
      try {
        const base64Data = btoa(unescape(encodeURIComponent(jsonStr)));
        formData.append('clientOcrData', base64Data);
      } catch (e) {
        formData.append('clientOcrData', jsonStr);
      }
    }
    return await api.upload(`/api/ekyc/sessions/${sessionId}/id-card`, formData);
  },

  // 3. Xác thực sinh trắc học khuôn mặt & Liveness
  verifyBiometrics: async (sessionId, videoOrImageBlob) => {
    const formData = new FormData();
    formData.append('video', videoOrImageBlob, 'biometric.jpg');
    return await api.upload(`/api/ekyc/sessions/${sessionId}/biometrics`, formData);
  },

  // 4. Lấy kết quả eKYC cuối cùng
  getResult: async (sessionId) => {
    return await api.get(`/api/ekyc/sessions/${sessionId}/result`);
  },

  // 5. Đăng ký tài khoản kèm eKYC (Customer & Caregiver)
  registerWithEkyc: async (data) => {
    return await api.post('/api/ekyc/register', data);
  },

  // 6. Đăng nhập bằng sinh trắc học khuôn mặt (Face ID Login)
  biometricLogin: async (faceImageBlob) => {
    const formData = new FormData();
    formData.append('faceImage', faceImageBlob, 'face_login.jpg');
    return await api.upload('/api/ekyc/biometric-login', formData);
  },
};

export default ekycService;
