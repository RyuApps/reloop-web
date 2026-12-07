/**
 * 認証 API
 */
import { request } from './client';

export const authApi = {
  register(username, expectedUid) {
    return request('/api/auth/register', { method: 'POST', data: { username }, authenticated: true, expectedUid });
  },

  getAccount(expectedUid) {
    return request('/api/auth/me', { authenticated: true, expectedUid });
  },
};
