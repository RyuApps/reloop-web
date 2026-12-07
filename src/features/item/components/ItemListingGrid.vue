<script setup>
/**
 * アイテム一覧のグリッド
 */
import { computed } from "vue";
import { useStore } from "vuex";

import ItemListingCard from "./ItemListingCard.vue";

defineProps({
  items: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  twoLoadingRows: { type: Boolean, default: false },
});

const store = useStore();
const favorites = computed(() => store.state.favorites);
const savedIds = computed(
  () => new Set(favorites.value.items.map(({ uid }) => uid)),
);

function toggleFavorite(item) {
  if (item.publishedItem)
    store.dispatch("favorites/toggle", item.publishedItem);
}
</script>

<template>
  <div v-if="items.length" class="listing-grid">
    <template v-for="item in items" :key="item.id">
      <slot
        name="card"
        :item="item"
        :favorite="savedIds.has(item.id)"
        :favorite-disabled="
          item.publishedItem &&
          (favorites.status !== 'ready' || favorites.pending)
        "
        :toggle-favorite="() => toggleFavorite(item)"
      >
        <ItemListingCard
          :item="item"
          :favorite="savedIds.has(item.id)"
          :favorite-disabled="
            item.publishedItem &&
            (favorites.status !== 'ready' || favorites.pending)
          "
          @favorite="toggleFavorite(item)"
        />
      </slot>
    </template>
  </div>
  <template v-else-if="loading">
    <span class="visually-hidden" role="status">アイテムを読み込み中…</span>
    <div
      class="listing-grid"
      :class="{ 'two-loading-rows': twoLoadingRows }"
      aria-hidden="true"
    >
      <div
        v-for="card in twoLoadingRows ? 8 : 4"
        :key="card"
        class="listing-placeholder bg-white"
      >
        <span class="placeholder-image" />
        <span class="placeholder-title" />
        <span class="placeholder-area" />
      </div>
    </div>
  </template>
  <p v-else class="empty-list text-center">該当するアイテムがありません。</p>
</template>

<style scoped>
.listing-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.listing-placeholder {
  padding: 6px 6px 12px;
  border-radius: 14px;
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
}

@media (max-width: 1050px) {
  .listing-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .two-loading-rows > :nth-child(n + 7) {
    display: none;
  }
}

@media (max-width: 760px) {
  .listing-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .two-loading-rows > :nth-child(n + 5) {
    display: none;
  }
}
</style>
