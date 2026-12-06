import { request } from './client';

export const metadataApi = {
  listItemCategories() {
    return request('/api/metadata/item-categories');
  },

  listListingStatuses() {
    return request('/api/metadata/listing-statuses');
  },
};
