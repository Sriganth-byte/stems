import api from './axiosConfig';

export const reportsApi = {
  get: (type) => api.get(`/reports/${type}`).then(r => r.data),
  export: async (type, format = 'csv') => {
    const response = await api.get('/reports/export', {
      params: { type, format },
      responseType: 'blob',
    });
    return response;
  },
};

export default reportsApi;
