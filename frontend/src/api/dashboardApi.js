import api from './axiosConfig';

export const dashboardApi = {
  getAdminDashboard: async () => {
    const response = await api.get('/dashboard/admin');
    return response.data;
  },

  getDepartmentHeadDashboard: async () => {
    const response = await api.get('/dashboard/department-head');
    return response.data;
  },

  getProjectManagerDashboard: async () => {
    const response = await api.get('/dashboard/project-manager');
    return response.data;
  },

  getEmployeeDashboard: async () => {
    const response = await api.get('/dashboard/employee');
    return response.data;
  },

  getClientDashboard: async () => {
    const response = await api.get('/dashboard/client');
    return response.data;
  },

  getViewerDashboard: async () => {
    const response = await api.get('/dashboard/viewer');
    return response.data;
  },

  getMyDashboard: async () => {
    const response = await api.get('/employees/me/dashboard');
    return response.data;
  },

  getMyPerformance: async () => {
    const response = await api.get('/employees/me/performance');
    return response.data;
  },
};

export default dashboardApi;