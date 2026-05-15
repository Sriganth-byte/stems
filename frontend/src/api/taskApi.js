import api from './axiosConfig';

export const taskApi = {
  getTasks: async (page = 1, perPage = 20, status = null, projectId = null, assignedTo = null) => {
    let url = `/tasks?page=${page}&per_page=${perPage}`;
    if (status) url += `&status=${status}`;
    if (projectId) url += `&project_id=${projectId}`;
    if (assignedTo) url += `&assigned_to=${assignedTo}`;
    const response = await api.get(url);
    return response.data;
  },

  getTask: async (taskId) => {
    const response = await api.get(`/tasks/${taskId}`);
    return response.data;
  },

  createTask: async (data) => {
    const response = await api.post('/tasks', data);
    return response.data;
  },

  updateTask: async (taskId, data) => {
    const response = await api.put(`/tasks/${taskId}`, data);
    return response.data;
  },

  deleteTask: async (taskId) => {
    const response = await api.delete(`/tasks/${taskId}`);
    return response.data;
  },

  updateTaskStatus: async (taskId, status) => {
    const response = await api.patch(`/tasks/${taskId}/status`, { status });
    return response.data;
  },

  updateTaskProgress: async (taskId, progress, note = null) => {
    const response = await api.patch(`/tasks/${taskId}/progress`, { progress, note });
    return response.data;
  },

  submitTask: async (taskId) => {
    const response = await api.post(`/tasks/${taskId}/submit`);
    return response.data;
  },

  approveTask: async (taskId) => {
    const response = await api.post(`/tasks/${taskId}/approve`);
    return response.data;
  },

  rejectTask: async (taskId, reason) => {
    const response = await api.post(`/tasks/${taskId}/reject`, { reason });
    return response.data;
  },

  getTaskComments: async (taskId) => {
    const response = await api.get(`/tasks/${taskId}/comments`);
    return response.data;
  },

  addTaskComment: async (taskId, comment, visibility = 'INTERNAL') => {
    const response = await api.post(`/tasks/${taskId}/comments`, { comment, visibility });
    return response.data;
  },

  getMyTasks: async () => {
    const response = await api.get('/employees/me/tasks');
    return response.data;
  },

  getDelayedTasks: async () => {
    const response = await api.get('/tasks/delayed');
    return response.data;
  },
};

export default taskApi;