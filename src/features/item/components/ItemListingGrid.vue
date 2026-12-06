<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';

import ItemListingCard from './ItemListingCard.vue';

defineProps({
  items: { type: Array, required: true },
  loading: { type: Boolean, default: false },
});

const store = useStore();
const favorites = computed(() => store.state.favorites);
const savedIds = computed(() => new Set(favorites.value.items.map(({ uid }) => uid)));

function toggleFavorite(item) {
  if (item.publishedItem) store.dispatch('favorites/toggle', item.publishedItem);
  else store.commit('toggleFavorite', item.id);
}
</script>

<template>
  <div v-if="items.length" class="listing-grid">
    <ItemListingCard
      v-for="item in items"
      :key="item.id"
      :item="item"
      :favorite="item.publishedItem ? savedIds.has(item.id) : store.state.favoriteIds.includes(item.id)"
      :favorite-disabled="item.publishedItem && (favorites.status !== 'ready' || favorites.pending)"
      @favorite="toggleFavorite(item)"
    />
  </div>
  <template v-else-if="loading">
    <span class="visually-hidden" role="status">アイテムを読み込み中…</span>
    <div class="listing-grid" aria-hidden="true">
      <div v-for="card in 4" :key="card" class="listing-placeholder">
        <span class="placeholder-image"/>
        <span class="placeholder-title"/>
        <span class="placeholder-area"/>
      </div>
    </div>
  </template>
  <p v-else class="empty-list">該当するアイテムがありません。</p>
</template>

<style scoped>
.listing-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.listing-placeholder {
  padding: 6px 6px 12px;
  border: 1px solid #dfe6dc;
  border-radius: 14px;
  background: #fff;
}

.listing-placeholder span {
  display: block;
  border-radius: 8px;
  background: #eaf0e9;
}

.placeholder-image {
  aspect-ratio: 4 / 3;
}

.placeholder-title {
  width: 62%;
  height: 15px;
  margin: 12px 8px 6px;
}

.placeholder-area {
  width: 35%;
  height: 11px;
  margin-inline: 8px;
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
  .listing-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}
</style>
