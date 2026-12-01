/**
 * CareGiv Platform — Care Sessions, Booking, Job Board, Check-in, & Logs Service
 */
import api from '../utils/api';

export const sessionService = {
  // Calculate price quote & test voucher
  calculateQuote: async (quoteRequest) => {
    return await api.post('/api/sessions/quote', quoteRequest);
  },

  // Book care session (via Customer Wallet or VNPay Sandbox)
  bookSession: async (bookRequest) => {
    return await api.post('/api/sessions/book', bookRequest);
  },

  // Cancel session
  cancelSession: async (sessionId) => {
    return await api.post(`/api/sessions/${sessionId}/cancel`);
  },

  // Get sessions for logged-in user (Customer or Caregiver)
  getMySessions: async () => {
    return await api.get('/api/sessions/my-sessions');
  },

  // Get current active shift for logged-in user (strictly validated by backend)
  getCurrentActiveShift: async () => {
    return await api.get('/api/sessions/current-active-shift');
  },

  // Get full session details with tasks, vitals, logs
  getSessionDetails: async (sessionId) => {
    return await api.get(`/api/sessions/${sessionId}`);
  },

  // Job board: available open shifts for caregivers
  getJobBoard: async () => {
    return await api.get('/api/sessions/job-board');
  },

  // Caregiver accepts open shift with expected arrival time
  acceptShift: async (sessionId, expectedArrivalTime = 20) => {
    return await api.post(`/api/sessions/${sessionId}/accept`, null, {
      params: { expectedArrivalTime },
    });
  },

  // Caregiver confirms receiving payment from customer
  confirmPayment: async (sessionId) => {
    return await api.post(`/api/sessions/${sessionId}/confirm-payment`);
  },

  // Caregiver reports payment dispute (Customer hasn't paid)
  reportPaymentDispute: async (sessionId, reason) => {
    return await api.post(`/api/sessions/${sessionId}/report-payment-dispute`, { reason });
  },

  // Trigger emergency replacement dispatch
  triggerEmergencyDispatch: async (sessionId) => {
    return await api.post(`/api/sessions/${sessionId}/emergency-dispatch`);
  },

  // GPS Check-in with selfie photo upload (multipart/form-data)
  checkIn: async (sessionId, latitude, longitude, selfieImage) => {
    const formData = new FormData();
    formData.append('latitude', latitude);
    formData.append('longitude', longitude);
    formData.append('selfie_image', selfieImage);
    return await api.upload(`/api/sessions/${sessionId}/check-in`, formData);
  },

  // Caregiver check-out
  checkOut: async (sessionId) => {
    return await api.post(`/api/sessions/${sessionId}/check-out`);
  },

  // Get session tasks checklist
  getTasks: async (sessionId) => {
    return await api.get(`/api/sessions/${sessionId}/tasks`);
  },

  // Mark task completed or toggle
  completeTask: async (sessionId, taskId, completed) => {
    const config = completed !== undefined ? { params: { completed } } : {};
    return await api.patch(`/api/sessions/${sessionId}/tasks/${taskId}`, null, config);
  },

  // Record vital signs (blood pressure, heart rate, temperature, spo2)
  recordVitals: async (sessionId, vitalsData) => {
    return await api.post(`/api/sessions/${sessionId}/vitals`, vitalsData);
  },

  // Record care log (meal photos, 10s video, voice note) (multipart/form-data)
  recordCareLog: async (sessionId, { logType, description, logPhoto, isVoiceGenerated }) => {
    const formData = new FormData();
    formData.append('log_type', logType);
    formData.append('description', description);
    if (logPhoto) formData.append('log_photo', logPhoto);
    if (isVoiceGenerated) formData.append('is_voice_generated', isVoiceGenerated);
    return await api.upload(`/api/sessions/${sessionId}/care-logs`, formData);
  },

  // Submit rating and review after session completed
  submitReview: async (sessionId, reviewData) => {
    return await api.post(`/api/sessions/${sessionId}/reviews`, reviewData);
  },

  // Customer approves session early and triggers escrow release
  approveSessionEarly: async (sessionId) => {
    return await api.post(`/api/settlement/${sessionId}/approve`);
  },

  // Customer opens dispute within 12h with multipart evidence
  disputeSession: async (sessionId, reason, evidenceFiles) => {
    const formData = new FormData();
    formData.append('reason', reason);
    if (evidenceFiles) {
      if (Array.isArray(evidenceFiles)) {
        evidenceFiles.forEach((file) => formData.append('evidence_files', file));
      } else {
        formData.append('evidence_files', evidenceFiles);
      }
    }
    return await api.upload(`/api/settlement/${sessionId}/dispute`, formData);
  },

  // 2-Way Chat and Direct Calling info for Care Session
  getSessionMessages: async (sessionId) => {
    return await api.get(`/api/sessions/${sessionId}/messages`);
  },

  sendSessionMessage: async (sessionId, content) => {
    return await api.post(`/api/sessions/${sessionId}/messages`, { content });
  },

  // Check 30-min pending confirmation timeouts
  checkTimeouts: async () => {
    return await api.post(`/api/sessions/check-timeouts`);
  },
};

export default sessionService;

