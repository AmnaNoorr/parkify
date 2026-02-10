import { apiGet, apiPost } from './client';

export const reservationsApi = {
  create: (body) => apiPost('/api/reservations', body),
  getUser: (params) => apiGet('/api/reservations/user', params),
  upcoming: (params) => apiGet('/api/reservations/upcoming', params),
  confirm: (id, paymentIntentId) => apiPost(`/api/reservations/${id}/confirm`, { paymentIntentId }),
  cancel: (id, refundAmount) => apiPost(`/api/reservations/${id}/cancel`, { refundAmount: refundAmount ?? 0 }),
  checkIn: (id) => apiPost(`/api/reservations/${id}/checkin`),
};
