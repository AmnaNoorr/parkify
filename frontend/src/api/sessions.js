import { apiGet, apiPost } from './client';

export const sessionsApi = {
  create: (body) => apiPost('/api/sessions', body),
  getActive: (spaceId) => apiGet('/api/sessions/active', { spaceId }),
  getUser: (params) => apiGet('/api/sessions/user', params),
  checkOut: (id, body) => apiPost(`/api/sessions/${id}/checkout`, body),
  extend: (id, body) => apiPost(`/api/sessions/${id}/extend`, body),
};
