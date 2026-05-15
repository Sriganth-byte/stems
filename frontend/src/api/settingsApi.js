import api from './axiosConfig';

export const settingsApi = {
  list: () => api.get('/settings').then((r) => r.data),
  public: () => api.get('/settings/public').then((r) => r.data),
  update: (key, payload) => api.put(`/settings/${key}`, payload).then((r) => r.data),
  create: (payload) => api.post('/settings', payload).then((r) => r.data),
  delete: (key) => api.delete(`/settings/${key}`).then((r) => r.data),
};

export default settingsApi;
