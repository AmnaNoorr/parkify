import { apiGet } from './client';

export const searchApi = {
  parking: (params) => apiGet('/api/search/parking', params),
  searchByCity: (city) => apiGet('/api/search/parking', { city }),
  recommendations: (params) => apiGet('/api/search/recommendations', params),
};
