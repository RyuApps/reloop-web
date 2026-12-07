/**
 * メッセージ API
 */
import { request } from './client';

const endpoint = '/api/transaction-messages';

export const transactionMessagesApi = {
  listConversations(expectedUid) {
    return request(endpoint, { authenticated: true, expectedUid });
  },

  getPartner(id, expectedUid) {
    return request(`${endpoint}/${encodeURIComponent(id)}/partner`, { authenticated: true, expectedUid });
  },

  listMessages(id, expectedUid) {
    return request(`${endpoint}/${encodeURIComponent(id)}`, { authenticated: true, expectedUid });
  },

  send(id, text, expectedUid) {
    return request(`${endpoint}/${encodeURIComponent(id)}`, {
      method: 'POST', data: { text }, authenticated: true, expectedUid,
    });
  },

  markRead(id, throughUid, expectedUid) {
    return request(`${endpoint}/${encodeURIComponent(id)}/read/${encodeURIComponent(throughUid)}`, {
      method: 'PUT', authenticated: true, expectedUid,
    });
  },
};
