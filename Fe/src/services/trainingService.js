/**
 * CareGiv Platform — Training, Quiz & Skill Badge System Service
 * Bridges Training Lessons, Video Lectures, SOP/Skill Quizzes, and Skill Badges
 */
import api from '../utils/api';

export const trainingService = {
  // Caregiver Center
  getLessons: async (badgeTarget = '') => {
    let url = '/api/caregiver/training/lessons';
    if (badgeTarget) url += `?badgeTarget=${encodeURIComponent(badgeTarget)}`;
    return await api.get(url);
  },

  getLessonById: async (id) => {
    return await api.get(`/api/caregiver/training/lessons/${id}`);
  },

  getBadgesAndProgress: async () => {
    return await api.get('/api/caregiver/training/my-badges');
  },

  getQuizQuestions: async (badgeTarget = 'SOP_ETHICS') => {
    return await api.get(`/api/caregiver/training/questions?badgeTarget=${encodeURIComponent(badgeTarget)}`);
  },

  submitQuiz: async (badgeTarget, answers) => {
    // If array of objects, convert to map { [id]: opt }
    let answersMap = {};
    if (Array.isArray(answers)) {
      answers.forEach((a) => {
        if (a && a.questionId) {
          answersMap[a.questionId] = a.selectedOption;
        }
      });
    } else if (answers && typeof answers === 'object') {
      answersMap = answers;
    }

    return await api.post(`/api/caregiver/training/submit-quiz?badgeTarget=${encodeURIComponent(badgeTarget)}`, answersMap);
  },

  // Admin Training & Quiz Bank Management
  adminGetLessons: async (category = '') => {
    let url = '/api/admin/training/lessons';
    if (category) url += `?category=${encodeURIComponent(category)}`;
    return await api.get(url);
  },

  adminCreateLesson: async (lessonData) => {
    return await api.post('/api/admin/training/lessons', lessonData);
  },

  adminUpdateLesson: async (id, lessonData) => {
    return await api.put(`/api/admin/training/lessons/${id}`, lessonData);
  },

  adminDeleteLesson: async (id) => {
    return await api.delete(`/api/admin/training/lessons/${id}`);
  },

  adminGetQuestions: async (badgeTarget = '') => {
    let url = '/api/admin/training/questions';
    if (badgeTarget) url += `?badgeTarget=${encodeURIComponent(badgeTarget)}`;
    return await api.get(url);
  },

  adminCreateQuestion: async (questionData) => {
    return await api.post('/api/admin/training/questions', questionData);
  },

  adminUpdateQuestion: async (id, questionData) => {
    return await api.put(`/api/admin/training/questions/${id}`, questionData);
  },

  adminDeleteQuestion: async (id) => {
    return await api.delete(`/api/admin/training/questions/${id}`);
  },
};

export default trainingService;
