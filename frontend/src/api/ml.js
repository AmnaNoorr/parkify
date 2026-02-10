import { apiGet, apiPost } from './client';

export const mlApi = {
  /* Demand Prediction */
  getDemandPrediction: (facilityId) =>
    apiGet('/api/ml/demand', facilityId ? { facilityId } : {}),
  getDemandFull: (facilityId) =>
    apiGet('/api/ml/demand/full', facilityId ? { facilityId } : {}),

  /* Recommendation Engine */
  getRecommendations: (params) => apiGet('/api/ml/recommendations', params),
  recordSelection: (selection) => apiPost('/api/ml/recommendations/select', selection),
  getUserProfile: () => apiGet('/api/ml/recommendations/profile'),

  /* Traffic Congestion */
  getTrafficReport: (hours) => apiGet('/api/ml/traffic', hours ? { hours } : {}),
  getTrafficAlerts: () => apiGet('/api/ml/traffic/alerts'),
  getAlternativeRoutes: (area) => apiGet('/api/ml/traffic/alternatives', area ? { area } : {}),
  getCorrelations: () => apiGet('/api/ml/traffic/correlations'),
};
