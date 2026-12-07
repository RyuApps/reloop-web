/**
 * 出品者の公開プロフィール API
 */
import { request } from './client';

export const sellersApi = {
  getProfile(uid, expectedUid) {
    return request(`/api/sellers/${encodeURIComponent(uid)}`, { authenticated: true, expectedUid });
  },
  getListings(uid, { status, page }, expectedUid) {
    const query = new URLSearchParams({ status, page: String(page) });
    return request(`/api/sellers/${encodeURIComponent(uid)}/items?${query}`, { authenticated: true, expectedUid });
  },
};
