import api from './axiosConfig';

export const automationApi = {
  jobs: () => api.get('/automation/jobs').then((r) => r.data),
  createJob: (payload) => api.post('/automation/jobs', payload).then((r) => r.data),
  toggleJob: (id, isActive) => api.patch(`/automation/jobs/${id}/toggle`, { is_active: isActive }).then((r) => r.data),
  runJob: (id) => api.post(`/automation/jobs/${id}/run`).then((r) => r.data),
  runOverdueCheck: () => api.post('/automation/run/overdue-check').then((r) => r.data),
  runDeadlineReminders: () => api.post('/automation/run/deadline-reminders').then((r) => r.data),
  runWorkloadCheck: () => api.post('/automation/run/workload-check').then((r) => r.data),
  runDailySummary: () => api.post('/automation/run/daily-summary').then((r) => r.data),
};

export default automationApi;
