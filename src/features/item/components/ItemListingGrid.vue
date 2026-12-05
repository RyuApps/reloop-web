<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';

import ItemListingCard from './ItemListingCard.vue';

defineProps({ items: { type: Array, required: true } });

const store = useStore();
const favoriteIds = computed(() => store.state.favoriteIds);
</script>

<template>
  <div v-if="items.length" class="listing-grid">
    <ItemListingCard
      v-for="item in items"
      :key="item.id"
      :item="item"
      :favorite="favoriteIds.includes(item.id)"
      @favorite="store.commit('toggleFavorite', $event)"
    />
  </div>
  <p v-else class="empty-list">該当するアイテムがありません。</p>
</template>

<style scoped>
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
  .listing-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}
</style>
