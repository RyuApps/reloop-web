import { request } from './client';

export const profileApi = {
  get(expectedUid) {
    return request('/api/profile', { authenticated: true, expectedUid });
  },

  update(data, expectedUid) {
    return request('/api/profile', { method: 'PUT', data, authenticated: true, expectedUid });
  },
};
