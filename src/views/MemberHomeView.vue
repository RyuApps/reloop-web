<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import FilterDropdown from '../components/ui/FilterDropdown.vue';
import ItemListingGrid from '../features/item/components/ItemListingGrid.vue';
import ListingCategoryStatus from '../features/item/components/ListingCategoryStatus.vue';
import { listingSortOptions, listingTypes } from '../features/item/listingOptions';
import { listingSamples } from '../features/item/listingSamples';
import { publishedListingCard } from '../features/item/publishedListingCard';
import { useListingCategories } from '../features/item/useListingCategories';

const route = useRoute();
const store = useStore();
const memberArea = computed(() => store.state.user.profile.area);
const filter = ref('all');
const sort = ref('newest');
const favoritesOnly = computed(() => route.query.view === 'favorites');
const { categories, categoryStatus, loadCategories } = useListingCategories();
const listingFilters = computed(() => [
  { id: 'all', label: 'すべて' },
  ...listingTypes,
  ...categories.value,
]);

const favorites = computed(() => store.state.favorites);
const categoryLabels = computed(() => new Map(categories.value.map(({ id, label }) => [id, label])));
const favoriteItems = computed(() => favorites.value.items.map((item) => publishedListingCard(item, categoryLabels.value)));

const visibleItems = computed(() => {
  const source = favoritesOnly.value ? favoriteItems.value : listingSamples;
  const matches = source.filter((item) =>
    (filter.value === 'all' || filter.value === item.type || filter.value === item.categoryCode),
  );
  return sort.value === 'oldest' ? matches.reverse() : matches;
});
</script>

<template>
  <div>
    <h1 v-if="favoritesOnly" class="favorites-title">お気に入り</h1>
    <section v-else class="member-hero" aria-labelledby="member-title">
      <div>
        <h1 id="member-title">身近な「ほしい」を見つけよう。</h1>
        <p>あなたの近くにも、まだ使えるモノがたくさんあります。</p>
      </div>
      <svg class="hero-house" viewBox="0 0 180 108" aria-hidden="true">
        <circle cx="49" cy="48" r="43" fill="#a6be98"/>
        <circle cx="138" cy="57" r="34" fill="#b4c9a6"/>
        <path d="M33 58 91 10l58 48v45H33Z" fill="#f7faf4"/>
        <path d="M79 103V68h24v35" fill="#8fa984"/>
      </svg>
    </section>

    <div class="filters" role="group" aria-label="アイテムの絞り込み">
      <button v-for="option in listingFilters" :key="option.id" type="button" :aria-pressed="filter === option.id" @click="filter = option.id">
        {{ option.label }}
      </button>
    </div>

    <ListingCategoryStatus :status="categoryStatus" @retry="loadCategories"/>
    <section aria-labelledby="listing-title">
      <div class="listing-heading">
        <h2 id="listing-title">
          <span>{{ favoritesOnly ? '登録したアイテム' : '近くのアイテム' }}</span>
          <span v-if="!favoritesOnly && memberArea" class="listing-area">- {{ memberArea }}</span>
        </h2>
        <FilterDropdown
          id="home-sort"
          v-model="sort"
          label="アイテムの並び順"
          :options="listingSortOptions"
          :show-label="false"
        />
      </div>
      <ItemListingGrid
        v-if="!favoritesOnly || favorites.status !== 'error'"
        :items="visibleItems"
        :loading="favoritesOnly && favorites.status === 'loading'"
      />
    </section>
  </div>
</template>

<style scoped>
.favorites-title {
  margin-top: 0;
}

.member-hero {
  display: flex;
  min-height: 146px;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: clamp(18px, 3vw, 32px);
  border-radius: 17px;
  background: #e6eedf;
}

.member-hero h1 {
  margin: 0 0 8px;
  color: #355535;
  font-size: clamp(1.45rem, 2.45vw, 2.3rem);
  font-weight: 800;
  line-height: 1.3;
}

.member-hero p {
  margin: 0;
  color: var(--reloop-muted);
  font-size: .9rem;
}

.hero-house {
  width: clamp(80px, 14vw, 168px);
  flex: 0 0 auto;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-block: 20px;
}

.filters button {
  flex: 1 0 auto;
  padding: 7px 14px;
  border: 1px solid #d7e0d5;
  border-radius: 99px;
  background: #fff;
  color: var(--reloop-ink);
  font-size: .86rem;
}

.filters button[aria-pressed='true'] {
  border-color: var(--reloop-green);
  background: var(--reloop-green);
  color: #fff;
}

.listing-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 13px;
}

.listing-heading h2 {
  display: flex;
  align-items: center;
  gap: .35em;
  margin: 0;
  font-size: clamp(1.2rem, 2vw, 1.65rem);
  font-weight: 750;
}

.listing-area {
  color: var(--reloop-muted);
  font-size: .65em;
  font-weight: 400;
  white-space: nowrap;
}

@media (max-width: 420px) {
  .hero-house {
    display: none;
  }
}
</style>
