/**
 * 本人のプロフィール API
 */
import { request } from './client';

export const profileApi = {
  get(expectedUid) {
    return request('/api/profile', { authenticated: true, expectedUid });
  },

  updateAvatar(image, expectedUid) {
    const data = new FormData();
    data.append('image', image, 'avatar.jpg');
    return request('/api/profile/avatar', { method: 'PUT', data, authenticated: true, expectedUid });
  },

  update(data, expectedUid) {
    return request('/api/profile', { method: 'PUT', data, authenticated: true, expectedUid });
  },
};
