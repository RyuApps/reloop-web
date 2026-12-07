/**
 * 出品とアイテム検索の API
 */
import { request } from './client';

function listingForm(part, listing, images) {
  const data = new FormData();
  data.append(part, new Blob([JSON.stringify(listing)], { type: 'application/json' }));
  images.forEach((image, index) => data.append('images', image, `item-${index + 1}.jpg`));
  return data;
}

export const itemsApi = {
  searchPublished(filters, expectedUid) {
    const query = new URLSearchParams(filters);
    return request(`/api/items?${query}`, { authenticated: true, expectedUid });
  },

  getPublished(uid, expectedUid) {
    return request(`/api/items/${encodeURIComponent(uid)}`, { authenticated: true, expectedUid });
  },

  publish(listing, images, expectedUid) {
    const data = listingForm('listing', listing, images);
    return request('/api/items', { method: 'POST', data, authenticated: true, expectedUid, timeout: 65000 });
  },

  getEditable(uid, expectedUid) {
    return request(`/api/items/mine/${encodeURIComponent(uid)}`, { authenticated: true, expectedUid });
  },

  update(uid, update, images, expectedUid) {
    const data = listingForm('update', update, images);
    return request(`/api/items/mine/${encodeURIComponent(uid)}`, {
      method: 'PUT', data, authenticated: true, expectedUid, timeout: 65000,
    });
  },

  withdraw(uid, expectedUid) {
    return request(`/api/items/mine/${encodeURIComponent(uid)}/withdraw`, {
      method: 'POST', authenticated: true, expectedUid,
    });
  },

  relist(uid, expectedUid) {
    return request(`/api/items/mine/${encodeURIComponent(uid)}/relist`, {
      method: 'POST', authenticated: true, expectedUid,
    });
  },

  listMine(expectedUid, { status, page }) {
    const query = new URLSearchParams({ status, page: String(page) });
    return request(`/api/items/mine?${query}`, { authenticated: true, expectedUid });
  },
};
