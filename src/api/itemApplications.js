/**
 * 取引申請 API
 */
import { request } from './client';

export const itemApplicationsApi = {
  listOffers(expectedUid) {
    return request('/api/item-applications/offers', { authenticated: true, expectedUid });
  },

  apply(listingUid, data, expectedUid) {
    return request(`/api/item-applications/${encodeURIComponent(listingUid)}`, {
      method: 'POST', data, authenticated: true, expectedUid,
    });
  },
};
