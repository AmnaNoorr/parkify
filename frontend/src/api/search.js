import { apiGet } from './client';

export const searchApi = {
  parking: (params) => apiGet('/api/search/parking', params),
  recommendations: (params) => apiGet('/api/search/recommendations', params),
};
