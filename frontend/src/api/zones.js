import { apiGet, apiPost, apiPut } from './client';

export const zonesApi = {
  list: (params) => apiGet('/api/zones', params),
  getById: (id) => apiGet(`/api/zones/${id}`),
  create: (body) => apiPost('/api/zones', body),
  update: (id, body) => apiPut(`/api/zones/${id}`, body),
};
