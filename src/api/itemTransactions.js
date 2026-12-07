/**
 * 取引管理 API
 */
import { request } from './client';

export const itemTransactionsApi = {
  list(section, page, expectedUid) {
    const query = new URLSearchParams({ section, page: String(page) });
    return request(`/api/transactions?${query}`, { authenticated: true, expectedUid });
  },

  updateStatus(uid, data, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/status`, {
      method: 'PUT', data, authenticated: true, expectedUid,
    });
  },

  listMeetingCandidates(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/meeting-candidates`, {
      authenticated: true, expectedUid,
    });
  },

  selectMeeting(uid, candidateUid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/meeting-selection`, {
      method: 'PUT', data: { candidateUid }, authenticated: true, expectedUid,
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

  listShipments(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/shipments`, { authenticated: true, expectedUid });
  },

  markShipped(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/shipment-dispatch`, {
      method: 'PUT', authenticated: true, expectedUid,
    });
  },

  markReceived(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/shipment-receipt`, {
      method: 'PUT', authenticated: true, expectedUid,
    });
  },

  getItemDetail(uid, itemUid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}/items/${encodeURIComponent(itemUid)}`, {
      authenticated: true, expectedUid,
    });
  },

  getDetail(uid, expectedUid) {
    return request(`/api/transactions/${encodeURIComponent(uid)}`, { authenticated: true, expectedUid });
  },
};
