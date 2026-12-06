import { request } from './client';

export const itemsApi = {
  publish(listing, images, expectedUid) {
    const data = new FormData();
    data.append('listing', new Blob([JSON.stringify(listing)], { type: 'application/json' }));
    images.forEach((image, index) => data.append('images', image, `item-${index + 1}.jpg`));
    return request('/api/items', { method: 'POST', data, authenticated: true, expectedUid, timeout: 65000 });
  },

  listMine(expectedUid, { status, page }) {
    const query = new URLSearchParams({ status, page: String(page) });
    return request(`/api/items/mine?${query}`, { authenticated: true, expectedUid });
  },
};
