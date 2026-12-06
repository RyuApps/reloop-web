import { request } from './client';

export const itemTransactionsApi = {
  list(section, page, expectedUid) {
    const query = new URLSearchParams({ section, page: String(page) });
    return request(`/api/transactions?${query}`, { authenticated: true, expectedUid });
  },

  updateStatus(uid, status, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/status`, {
      method: 'PUT', data: { status }, authenticated: true, expectedUid,
    });
  },

  saveMeeting(uid, data, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/meeting`, {
      method: 'PUT', data, authenticated: true, expectedUid,
    });
  },

  completeHandover(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/handover-completion`, {
      method: 'PUT', authenticated: true, expectedUid,
    });
  },

  getDetail(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}`, { authenticated: true, expectedUid });
  },
};
