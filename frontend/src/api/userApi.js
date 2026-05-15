import api from './axiosConfig';

export const userApi = {
  getUsers: async (page = 1, perPage = 20) => {
    const response = await api.get(`/admin/users?page=${page}&per_page=${perPage}`);
    return response.data;
  },

  getUser: async (userId) => {
    const response = await api.get(`/admin/users/${userId}`);
    return response.data;
  },

  createUser: async (data) => {
    const response = await api.post('/admin/users', data);
    return response.data;
  },

  updateUser: async (userId, data) => {
    const response = await api.put(`/admin/users/${userId}`, data);
    return response.data;
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
  },

  getUserProfile: async (userId) => {
    const response = await api.get(`/employees/${userId}/profile`);
    return response.data;
  },
};

export default userApi;