/**
 * 出品カテゴリーの取得と状態管理
 */
import { onMounted, readonly, ref } from 'vue';

import { metadataApi } from '../../api/metadata';

const categories = ref([]);
const categoryStatus = ref('idle');

async function loadCategories() {
  if (categoryStatus.value === 'loading' || categoryStatus.value === 'loaded') return;

  categoryStatus.value = 'loading';
  try {
    const options = await metadataApi.listItemCategories();
    const validOptions = Array.isArray(options) && options.every((option) =>
      option && typeof option.id === 'string' && option.id.trim()
      && typeof option.label === 'string' && option.label.trim(),
    );
    if (!validOptions || new Set(options.map(({ id }) => id)).size !== options.length) {
      throw new Error('カテゴリー一覧の形式が正しくありません。');
    }
    categories.value = options;
    categoryStatus.value = 'loaded';
  } catch {
    categoryStatus.value = 'error';
  }
}

export function useListingCategories() {
  onMounted(loadCategories);
  return { categories: readonly(categories), categoryStatus: readonly(categoryStatus) };
}
