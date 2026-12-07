/**
 * お知らせ API
 */
import { request } from './client';

export const notificationsApi = {
  list(expectedUid) {
    return request('/api/notifications', { authenticated: true, expectedUid });
  },

  markRead(id, expectedUid) {
    const path = id ? `/api/notifications/${encodeURIComponent(id)}/read` : '/api/notifications/read-all';
    return request(path, { method: 'PUT', authenticated: true, expectedUid });
  },
};
