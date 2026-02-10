import { apiGet, apiPost, apiPatch } from './client';

export const violationsApi = {
  list: (params) => apiGet('/api/violations', params),
  getById: (id) => apiGet(`/api/violations/${id}`),
  report: (body) => apiPost('/api/violations', body),
  stats: (params) => apiGet('/api/violations/stats', params),
  hotspots: (params) => apiGet('/api/violations/hotspots', params),
  repeatOffenders: (params) => apiGet('/api/violations/repeat-offenders', params),
  updateStatus: (id, status, notes) => apiPatch(`/api/violations/${id}/status`, { status, notes }),
  payment: (id, paymentIntentId) => apiPost(`/api/violations/${id}/payment`, { paymentIntentId }),
  appeal: (id, appealReason) => apiPost(`/api/violations/${id}/appeal`, { appealReason }),
};
