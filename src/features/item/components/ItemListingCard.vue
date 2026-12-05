<script setup>
import ItemFavoriteIcon from './ItemFavoriteIcon.vue';
import SellerAvatar from './SellerAvatar.vue';
import ItemPhoto from './ItemPhoto.vue';

defineProps({
  item: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
});
defineEmits(['favorite']);
</script>

<template>
  <article class="listing">
    <div class="listing-media">
      <ItemPhoto :item="item"/>
      <span class="listing-type" :class="{ exchange: item.type === 'exchange' }">
        {{ item.type === 'exchange' ? '交換' : '無償譲渡' }}
      </span>
      <button
        class="favorite-button"
        type="button"
        :aria-label="item.name + 'のお気に入り'"
        :aria-pressed="favorite"
        @click="$emit('favorite', item.id)"
      >
        <ItemFavoriteIcon :selected="favorite"/>
      </button>
    </div>
    <div class="listing-copy">
      <div>
        <h3>
          <RouterLink class="listing-link" :to="{ name: 'item-detail', params: { id: item.id } }">
            {{ item.name }}
          </RouterLink>
        </h3>
        <p>{{ item.area }}</p>
      </div>
      <SellerAvatar v-if="item.seller" :name="item.seller"/>
    </div>
  </article>
</template>

<style scoped>
.listing {
  position: relative;
  min-width: 0;
  overflow: hidden;
  padding: 6px;
  border: 1px solid #dfe6dc;
  border-radius: 14px;
  background: #fff;
}

.listing-media {
  position: relative;
  display: grid;
  align-content: center;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: #e9e2d8;
}

.listing-type,
.favorite-button {
  position: absolute;
  top: 8px;
}

.listing-type {
  left: 8px;
  padding: 4px 8px;
  border-radius: 6px;
  background: #e3f1e4;
  color: #24563a;
  font-size: .75rem;
  font-weight: 650;
}

.exchange {
  background: #f6ecd5;
  color: #63461d;
}

.favorite-button {
  z-index: 2;
  right: 8px;
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #fff;
  color: var(--reloop-green);
}

.listing-copy {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 8px 8px;
}

.listing-link {
  color: inherit;
  text-decoration: none;
}

.listing-link::after {
  position: absolute;
  z-index: 1;
  inset: 0;
  content: '';
}

h3 {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 700;
}

p {
  margin: 0;
  color: var(--reloop-muted);
  font-size: .83rem;
}
</style>
