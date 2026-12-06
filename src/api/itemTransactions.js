import { request } from './client';

export const itemTransactionsApi = {
  list(section, page, expectedUid) {
    const query = new URLSearchParams({ section, page: String(page) });
    return request(`/api/transactions?${query}`, { authenticated: true, expectedUid });
  },

  getDetail(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}`, { authenticated: true, expectedUid });
  },
};
