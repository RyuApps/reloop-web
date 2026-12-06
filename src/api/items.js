import { request } from './client';

export const itemsApi = {
  listCategories() {
    return request('/api/items/categories');
  },
};
