import api from './axiosConfig';

export const projectApi = {
  getProjects: async (page = 1, perPage = 20, status = null, departmentId = null) => {
    let url = `/projects?page=${page}&per_page=${perPage}`;
    if (status) url += `&status=${status}`;
    if (departmentId) url += `&department_id=${departmentId}`;
    const response = await api.get(url);
    return response.data;
  },

  getProject: async (projectId) => {
    const response = await api.get(`/projects/${projectId}`);
    return response.data;
  },

  createProject: async (data) => {
    const response = await api.post('/projects', data);
    return response.data;
  },

  updateProject: async (projectId, data) => {
    const response = await api.put(`/projects/${projectId}`, data);
    return response.data;
  },

  deleteProject: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}`);
    return response.data;
  },

  getProjectTasks: async (projectId) => {
    const response = await api.get(`/projects/${projectId}/tasks`);
    return response.data;
  },

  getProjectStats: async (projectId) => {
    const response = await api.get(`/projects/${projectId}/stats`);
    return response.data;
  },

  getClientProjects: async () => {
    const response = await api.get('/client/projects');
    return response.data;
  },

  addFeedback: async (projectId, feedback) => {
    const response = await api.post(`/client/projects/${projectId}/feedback`, { feedback });
    return response.data;
  },
};

export default projectApi;