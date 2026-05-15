import api from './axiosConfig';

export const departmentApi = {
  getDepartments: async (page = 1, perPage = 20) => {
    const response = await api.get(`/admin/departments?page=${page}&per_page=${perPage}`);
    return response.data;
  },

  getDepartment: async (departmentId) => {
    const response = await api.get(`/admin/departments/${departmentId}`);
    return response.data;
  },

  createDepartment: async (data) => {
    const response = await api.post('/admin/departments', data);
    return response.data;
  },

  updateDepartment: async (departmentId, data) => {
    const response = await api.put(`/admin/departments/${departmentId}`, data);
    return response.data;
  },

  deleteDepartment: async (departmentId) => {
    const response = await api.delete(`/admin/departments/${departmentId}`);
    return response.data;
  },

  getMyDepartmentDashboard: async () => {
    const response = await api.get('/departments/my-department/dashboard');
    return response.data;
  },

  getMyDepartmentEmployees: async () => {
    const response = await api.get('/departments/my-department/employees');
    return response.data;
  },

  getMyDepartmentProjects: async () => {
    const response = await api.get('/departments/my-department/projects');
    return response.data;
  },
};

export default departmentApi;