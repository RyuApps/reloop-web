<script setup>
import { computed, nextTick, ref } from 'vue';

import ItemListingCard from '../features/item/components/ItemListingCard.vue';
import { listingFilters, listingSamples } from '../features/item/listingSamples';
import MemberSidebar from '../layouts/MemberSidebar.vue';

const memberArea = '世田谷区';
const query = ref('');
const filter = ref('all');
const sort = ref('newest');
const favorites = ref(new Set());
const favoritesOnly = ref(false);
const activeMenu = computed(() => favoritesOnly.value ? 'favorites' : 'home');
const searchField = ref(null);
const searchOpen = ref(false);

const visibleItems = computed(() => {
  const term = query.value.trim().toLocaleLowerCase('ja');
  const matches = listingSamples.filter((item) =>
    (filter.value === 'all' || filter.value === item.type || filter.value === item.category)
    && (!favoritesOnly.value || favorites.value.has(item.id))
    && [item.name, item.area].some((text) => text.toLocaleLowerCase('ja').includes(term)),
  );
  return sort.value === 'oldest' ? matches.reverse() : matches;
});

function toggleFavorite(id) {
  if (favorites.value.has(id)) favorites.value.delete(id);
  else favorites.value.add(id);
}

async function selectNavigation(id) {
  if (id === 'home') {
    favoritesOnly.value = false;
    filter.value = 'all';
    query.value = '';
    searchOpen.value = false;
  } else if (id === 'search') {
    favoritesOnly.value = false;
    searchOpen.value = true;
    await nextTick();
    if (searchField.value) searchField.value.focus();
  } else if (id === 'favorites') {
    favoritesOnly.value = !favoritesOnly.value;
  }
}
</script>

<template>
  <div class="member-home">
    <MemberSidebar :active-menu="activeMenu" :search-open="searchOpen" @select="selectNavigation"/>

    <div class="member-content">
      <div class="member-feed">
        <div v-if="searchOpen" class="search-box">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>
          </svg>
          <input ref="searchField" v-model="query" type="search" aria-label="アイテムを検索" placeholder="何をお探しですか？">
        </div>
        <section class="member-hero" aria-labelledby="member-title">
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

        <section aria-labelledby="listing-title">
          <div class="listing-heading">
            <h2 id="listing-title">
              <span>{{ favoritesOnly ? 'お気に入り' : '近くのアイテム' }}</span>
              <span v-if="!favoritesOnly" class="listing-area">- {{ memberArea }}</span>
            </h2>
            <select v-model="sort" aria-label="アイテムの並び順">
              <option value="newest">新着順</option>
              <option value="oldest">古い順</option>
            </select>
          </div>
          <div v-if="visibleItems.length" class="listing-grid">
            <ItemListingCard v-for="item in visibleItems" :key="item.id" :item="item" :favorite="favorites.has(item.id)" @favorite="toggleFavorite"/>
          </div>
          <p v-else class="empty-list">該当するアイテムがありません。</p>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.member-home {
  display: grid;
  grid-template-columns: clamp(200px, 18vw, 254px) minmax(0, 1fr);
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #f5f7f3;
}

.member-content {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
}

.search-box {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0 14px;
  border-radius: 10px;
  background: #f0f3ee;
  color: var(--reloop-muted);
}

.search-box svg {
  flex-shrink: 0;
}

.search-box input {
  width: 100%;
  min-width: 0;
  min-height: 46px;
  border: 0;
  background: transparent;
  color: var(--reloop-ink);
}

.member-feed {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  padding: clamp(16px, 3vw, 36px);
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

.listing-heading select {
  padding: 5px;
  border: 0;
  background: transparent;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.listing-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.empty-list {
  padding: 30px 16px;
  border-radius: 12px;
  background: #fff;
  color: var(--reloop-muted);
  text-align: center;
}

@media (max-width: 1050px) {
  .listing-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .member-home {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .listing-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}

@media (max-width: 420px) {
  .hero-house {
    display: none;
  }
}
</style>
