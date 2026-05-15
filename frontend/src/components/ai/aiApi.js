import api from '../../api/axiosConfig';

const unwrap = (response) => response.data;

const aiApi = {
  health: async () => unwrap(await api.get('/ai/health')),
  chat: async (payload) => unwrap(await api.post('/ai/chat', payload)),
  projectSummary: async (projectId) => unwrap(await api.post(`/ai/projects/${projectId}/summary`, {})),
  taskSummary: async (taskId) => unwrap(await api.post(`/ai/tasks/${taskId}/summary`, {})),
  dashboardInsights: async (pageContext = {}) => unwrap(await api.post('/ai/dashboard/insights', { page_context: pageContext })),
  projectRisk: async (projectId) => unwrap(await api.post(`/ai/projects/${projectId}/risk`, {})),
  taskRisk: async (taskId) => unwrap(await api.post(`/ai/tasks/${taskId}/risk`, {})),
  generateDescription: async (payload) => unwrap(await api.post('/ai/tasks/generate-description', payload)),
  generateAcceptanceCriteria: async (payload) => unwrap(await api.post('/ai/tasks/generate-acceptance-criteria', payload)),
  statusUpdate: async (taskId, note) => unwrap(await api.post(`/ai/tasks/${taskId}/status-update`, { note })),
  explainReport: async (payload) => unwrap(await api.post('/ai/reports/explain', payload)),
  search: async (message) => unwrap(await api.post('/ai/search', { message })),
};

export default aiApi;
