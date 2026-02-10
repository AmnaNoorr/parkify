import { apiGet, apiPost, apiPut } from './client';

export const tenantsApi = {
  list: (params) => apiGet('/api/tenants', params),
  getById: (id) => apiGet(`/api/tenants/${id}`),
  create: (body) => apiPost('/api/tenants', body),
  update: (id, body) => apiPut(`/api/tenants/${id}`, body),
};
