/**
 * アイテム通報 API
 */
import { request } from './client';

export function reportItem(listingUid, data, expectedUid) {
  return request(`/api/item-reports/${encodeURIComponent(listingUid)}`, {
    method: 'POST', data, authenticated: true, expectedUid,
  });
}
