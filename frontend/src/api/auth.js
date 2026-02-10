import { apiPost, apiGet, apiPut } from './client';

export const authApi = {
  register: (body) => apiPost('/api/auth/register', body),
  login: (body) => apiPost('/api/auth/login', body),
  getProfile: () => apiGet('/api/auth/profile'),
  updateProfile: (body) => apiPut('/api/auth/profile', body),
};
