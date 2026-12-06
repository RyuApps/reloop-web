<script setup>
import { computed, ref } from 'vue';

import FilterDropdown from '../components/ui/FilterDropdown.vue';
import ItemListingGrid from '../features/item/components/ItemListingGrid.vue';
import ListingCategoryStatus from '../features/item/components/ListingCategoryStatus.vue';
import { listingSortOptions, listingTypes } from '../features/item/listingOptions';
import { listingSamples } from '../features/item/listingSamples';
import { useListingCategories } from '../features/item/useListingCategories';

const keyword = ref('');
const category = ref('');
const area = ref('');
const type = ref('');
const sort = ref('newest');

const { categories, categoryStatus, loadCategories } = useListingCategories();
const categoryOptions = computed(() => [
  { id: '', label: 'すべてのカテゴリー' },
  ...categories.value,
]);
const areas = [...new Set(listingSamples.map((item) => item.area))].sort((left, right) => left.localeCompare(right, 'ja'));
const areaOptions = [{ id: '', label: 'すべてのエリア' }, ...areas.map((name) => ({ id: name, label: name }))];
const typeOptions = [
  { id: '', label: 'すべての取引方法' },
  ...listingTypes,
];

const categoryLabels = computed(() => new Map(categories.value.map(({ id, label }) => [id, label])));
const results = computed(() => {
  const term = keyword.value.trim().normalize('NFKC').toLocaleLowerCase('ja');
  const matches = listingSamples.filter((item) =>
    (!category.value || item.categoryCode === category.value)
    && (!area.value || item.area === area.value)
    && (!type.value || item.type === type.value)
    && [item.name, item.area, categoryLabels.value.get(item.categoryCode) || item.category].some((value) =>
      value.normalize('NFKC').toLocaleLowerCase('ja').includes(term),
    ),
  );
  return sort.value === 'oldest' ? matches.reverse() : matches;
});

function clearFilters() {
  keyword.value = '';
  category.value = '';
  area.value = '';
  type.value = '';
  sort.value = 'newest';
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
          <input v-model="keyword" type="search" placeholder="アイテム名やエリアを入力">
        </span>
      </label>

      <div class="search-filters">
        <FilterDropdown id="search-category" v-model="category" label="カテゴリー" :options="categoryOptions" searchable/>
        <FilterDropdown id="search-area" v-model="area" label="エリア" :options="areaOptions" searchable/>
        <FilterDropdown id="search-type" v-model="type" label="取引方法" :options="typeOptions"/>
        <button class="clear-button" type="button" @click="clearFilters">条件をクリア</button>
      </div>
      <ListingCategoryStatus :status="categoryStatus" @retry="loadCategories"/>
    </section>

    <section aria-labelledby="search-results">
      <div class="results-heading">
        <h2 id="search-results">検索結果 <span role="status">{{ results.length }}件</span></h2>
        <FilterDropdown id="search-sort" v-model="sort" label="アイテムの並び順" :options="listingSortOptions" :show-label="false"/>
      </div>
      <ItemListingGrid :items="results"/>
    </section>
  </div>
</template>

<style scoped>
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
  border: 1px solid #dfe6dc;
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
