import { apiGet, apiPost, apiPut, apiDelete } from './client';

export const facilitiesApi = {
  list: (params) => apiGet('/api/facilities', params),
  getById: (id) => apiGet(`/api/facilities/${id}`),
  getStats: (id) => apiGet(`/api/facilities/${id}/stats`),
  searchNearby: (params) => apiGet('/api/facilities/search/nearby', params),
  create: (body) => apiPost('/api/facilities', body),
  update: (id, body) => apiPut(`/api/facilities/${id}`, body),
  delete: (id) => apiDelete(`/api/facilities/${id}`),
};
