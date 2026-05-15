import api from './axiosConfig';

export const publicApi = {
  getLandingMetrics: async () => {
    const response = await api.get('/dashboard/public/landing-metrics');
    return response.data;
  },
};

export default publicApi;
