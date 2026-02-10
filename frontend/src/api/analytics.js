import { apiGet } from './client';

export const analyticsApi = {
  occupancy: (params) => apiGet('/api/analytics/occupancy', params),
  revenue: (params) => apiGet('/api/analytics/revenue', params),
  dashboard: () => apiGet('/api/analytics/dashboard'),
  facilityPerformance: (facilityId, params) =>
    apiGet(`/api/analytics/facility/${facilityId}/performance`, params),
};
