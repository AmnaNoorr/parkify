import { apiGet, apiPost, apiPatch, apiDelete } from './client';

export const spacesApi = {
  getById: (id) => apiGet(`/api/spaces/${id}`),
  getByFacility: (facilityId, params) => apiGet(`/api/facilities/${facilityId}/spaces`, params),
  create: (body) => apiPost('/api/spaces', body),
  updateStatus: (id, status) => apiPatch(`/api/spaces/${id}/status`, { status }),
  bulkUpdateStatus: (spaceIds, status) => apiPatch('/api/spaces/bulk-status', { spaceIds, status }),
  delete: (id) => apiDelete(`/api/spaces/${id}`),
};
