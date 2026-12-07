/**
 * お気に入り API
 */
import { request } from './client';

export const favoritesApi = {
  list(expectedUid) {
    return request('/api/favorites', { authenticated: true, expectedUid });
  },

  set(uid, selected, expectedUid) {
    return request(`/api/favorites/${encodeURIComponent(uid)}`, {
      method: selected ? 'PUT' : 'DELETE',
      authenticated: true,
      expectedUid,
    });
  },
};
