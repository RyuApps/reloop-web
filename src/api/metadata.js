/**
 * 選択肢データの取得 API
 */
import { request } from './client';

export const metadataApi = {
  listItemReportReasons() {
    return request('/api/metadata/item-report-reasons');
  },

  listItemCategories() {
    return request('/api/metadata/item-categories');
  },

  listTransactionSections() {
    return request('/api/metadata/transaction-sections');
  },

  listListingStatuses() {
    return request('/api/metadata/listing-statuses');
  },
};
