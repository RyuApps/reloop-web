<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useStore } from 'vuex';

import { itemsApi } from '../api/items';
import FilterDropdown from '../components/ui/FilterDropdown.vue';
import ItemListingGrid from '../features/item/components/ItemListingGrid.vue';
import ListingCategoryStatus from '../features/item/components/ListingCategoryStatus.vue';
import { listingSortOptions, listingTypes } from '../features/item/listingOptions';
import { publishedListingCard } from '../features/item/publishedListingCard';
import { useListingCategories } from '../features/item/useListingCategories';

import { usePageLoadError } from '../router/usePageLoadError';

const { showPageLoadError, retryFilters } = usePageLoadError();
const store = useStore();
const keyword = ref(retryFilters ? retryFilters.keyword : '');
const category = ref(retryFilters ? retryFilters.category : '');
const area = ref(retryFilters ? retryFilters.area : '');
const type = ref(retryFilters ? retryFilters.type : '');
const sort = ref(retryFilters ? retryFilters.sort : 'newest');
const page = ref(retryFilters ? retryFilters.page : 1);
const items = ref([]);
const areas = ref([]);
const totalElements = ref(0);
const totalPages = ref(0);
const searchStatus = ref('loading');
let requestVersion = 0;
let searchTimer;

const { categories, categoryStatus } = useListingCategories();
watch(categoryStatus, (status) => {
  if (status === 'error') {
    showPageLoadError('カテゴリーを読み込めませんでした', {
      keyword: keyword.value, category: category.value, area: area.value,
      type: type.value, sort: sort.value, page: page.value,
    });
  }
}, { immediate: true });
const categoryOptions = computed(() => [
  { id: '', label: 'すべてのカテゴリー' },
  ...categories.value,
]);
const areaOptions = computed(() => [
  { id: '', label: 'すべてのエリア' },
  ...areas.value.map((name) => ({ id: name, label: name })),
]);
const typeOptions = [
  { id: '', label: 'すべての取引方法' },
  ...listingTypes,
];

const categoryLabels = computed(() => new Map(categories.value.map(({ id, label }) => [id, label])));
const results = computed(() => items.value.map((item) => publishedListingCard(item, categoryLabels.value)));

async function loadResults(version) {
  const expectedUid = store.state.auth.firebaseUid;
  if (!expectedUid) return;

  searchStatus.value = 'loading';
  try {
    const result = await itemsApi.searchPublished({
      keyword: keyword.value.trim(),
      category: category.value,
      area: area.value,
      tradeType: type.value,
      order: sort.value,
      page: String(page.value),
    }, expectedUid);
    if (version !== requestVersion || expectedUid !== store.state.auth.firebaseUid) return;
    if (!result || !Array.isArray(result.items) || !Array.isArray(result.areas)
      || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0
      || !Number.isSafeInteger(result.totalElements) || result.totalElements < 0) {
      throw new Error('検索結果の形式が正しくありません。');
    }
    if (page.value > Math.max(1, result.totalPages)) {
      page.value = Math.max(1, result.totalPages);
      return;
    }
    items.value = result.items;
    areas.value = result.areas;
    totalElements.value = result.totalElements;
    totalPages.value = result.totalPages;
    searchStatus.value = 'loaded';
  } catch {
    if (version === requestVersion && expectedUid === store.state.auth.firebaseUid) {
      showPageLoadError('検索結果を読み込めませんでした', {
        keyword: keyword.value, category: category.value, area: area.value,
        type: type.value, sort: sort.value, page: page.value,
      });
      searchStatus.value = 'error';
    }
  }
}

watch([() => store.state.auth.firebaseUid, keyword, category, area, type, sort, page], (current, previous) => {
  clearTimeout(searchTimer);
  const version = ++requestVersion;

  if (previous.length && current.slice(0, -1).some((value, index) => value !== previous[index])) {
    items.value = [];
    totalPages.value = 0;
    totalElements.value = 0;
    if (page.value !== 1) {
      page.value = 1;
      return;
    }
  }
  searchStatus.value = 'loading';
  if (previous.length && current[1] !== previous[1]) {
    searchTimer = setTimeout(() => loadResults(version), 250);
  } else {
    loadResults(version);
  }
}, { immediate: true });

onBeforeUnmount(() => {
  clearTimeout(searchTimer);
  requestVersion++;
});

function clearFilters() {
  keyword.value = '';
  category.value = '';
  area.value = '';
  type.value = '';
  sort.value = 'newest';
  page.value = 1;
}
</script>

<template>
  <div>
    <h1>アイテムを探す</h1>

    <section class="search-panel" aria-label="検索条件">
      <label>
        キーワード
        <span class="search-input">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>
          </svg>
          <input v-model="keyword" type="search" maxlength="100" placeholder="アイテム名やエリアを入力">
        </span>
      </label>

      <div class="search-filters">
        <FilterDropdown id="search-category" v-model="category" label="カテゴリー" :options="categoryOptions" searchable/>
        <FilterDropdown id="search-area" v-model="area" label="エリア" :options="areaOptions" searchable/>
        <FilterDropdown id="search-type" v-model="type" label="取引方法" :options="typeOptions"/>
        <button class="clear-button" type="button" @click="clearFilters">条件をクリア</button>
      </div>
      <ListingCategoryStatus :status="categoryStatus"/>
    </section>

    <section aria-labelledby="search-results" :aria-busy="searchStatus === 'loading'">
      <div class="results-heading">
        <h2 id="search-results">検索結果 <span v-if="searchStatus === 'loaded' || totalElements">{{ totalElements }}件</span></h2>
        <FilterDropdown id="search-sort" v-model="sort" label="アイテムの並び順" :options="listingSortOptions" :show-label="false"/>
      </div>
      <ItemListingGrid v-if="results.length || searchStatus !== 'error'" :items="results" :loading="searchStatus === 'loading'"/>
      <nav v-if="totalPages > 1 && searchStatus !== 'error'" class="search-pagination" aria-label="検索結果のページ">
        <button class="clear-button" type="button" :disabled="page <= 1 || searchStatus === 'loading'" @click="page--">前へ</button>
        <span>{{ page }} / {{ totalPages }}ページ</span>
        <button class="clear-button" type="button" :disabled="page >= totalPages || searchStatus === 'loading'" @click="page++">次へ</button>
      </nav>
    </section>
  </div>
</template>

<style scoped>
.search-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 20px;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.search-pagination span {
  min-width: 9ch;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.search-pagination button:disabled {
  opacity: .5;
}

h1 {
  margin: 0 0 20px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 800;
}

.search-panel {
  display: grid;
  gap: 16px;
  margin-bottom: 24px;
  padding: clamp(14px, 2vw, 24px);
  border-radius: 15px;
  background: #fff;
}

.search-panel label {
  display: grid;
  min-width: 0;
  gap: 6px;
  font-size: .86rem;
  font-weight: 650;
}

.search-input {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-inline: 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 14px;
  background: #fff;
  color: var(--reloop-muted);
}

.search-input:focus-within {
  border-color: var(--reloop-green);
  box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.search-input svg {
  flex-shrink: 0;
}

.search-input input {
  width: 100%;
  min-width: 0;
  min-height: 50px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-ink);
  font-weight: 400;
}

.search-input input:focus-visible {
  outline: 0;
}

.search-input input::-webkit-search-cancel-button {
  appearance: none;
  width: 14px;
  height: 14px;
  margin-inline-start: 10px;
  background: center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m4 4 8 8m0-8-8 8' stroke='%234e6156' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E");
  cursor: pointer;
}

.search-filters {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  align-items: end;
  gap: 12px;
}

.clear-button {
  min-height: 46px;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: var(--reloop-green);
  font-size: .85rem;
  font-weight: 550;
  white-space: nowrap;
}

.clear-button:hover {
  background: #edf5eb;
}

.results-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 13px;
}

.results-heading h2 {
  margin: 0;
  font-size: clamp(1.2rem, 2vw, 1.65rem);
  font-weight: 750;
}

.results-heading span {
  margin-inline-start: .4em;
  color: var(--reloop-muted);
  font-size: .75em;
  font-weight: 400;
}

@media (max-width: 900px) {
  .search-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
