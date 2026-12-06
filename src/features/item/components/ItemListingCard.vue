<script setup>
import ItemFavoriteIcon from './ItemFavoriteIcon.vue';
import SellerAvatar from './SellerAvatar.vue';
import ItemPhoto from './ItemPhoto.vue';

defineProps({
  item: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  favoriteDisabled: { type: Boolean, default: false },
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
        :disabled="favoriteDisabled"
        @click="$emit('favorite', item.id)"
      >
        <ItemFavoriteIcon :selected="favorite"/>
      </button>
    </div>
    <div class="listing-copy">
      <div class="listing-text">
        <h3>
          <RouterLink class="listing-link" :to="{ name: 'item-detail', params: { id: item.id } }">
            {{ item.name }}
          </RouterLink>
        </h3>
        <p v-if="item.category || item.area" class="listing-details">
          <span v-if="item.category" class="listing-detail">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3.5 4h7.2l9.4 9.4a1.6 1.6 0 0 1 0 2.3l-4.4 4.4a1.6 1.6 0 0 1-2.3 0L4 10.7V4Z"/>
              <circle cx="8" cy="8" r="1"/>
            </svg>
            <span>{{ item.category }}</span>
          </span>
          <span v-if="item.category && item.area" class="listing-detail-divider" aria-hidden="true"/>
          <span v-if="item.area" class="listing-detail listing-detail-area">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 10.5c0 4.5-7 9.5-7 9.5s-7-5-7-9.5a7 7 0 1 1 14 0Z"/>
              <circle cx="12" cy="10" r="2.3"/>
            </svg>
            <span>{{ item.area }}</span>
          </span>
        </p>
      </div>
      <SellerAvatar v-if="item.seller" :name="item.seller" :src="item.sellerAvatarUrl || ''"/>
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

.listing-text {
  min-width: 0;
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
  overflow-wrap: anywhere;
}

.listing-details {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  color: var(--reloop-muted);
  font-size: .83rem;
}

.listing-detail {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 4px;
}

.listing-detail svg {
  flex: 0 0 auto;
}

.listing-detail > span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.listing-detail-area {
  flex: 0 1 auto;
}

.listing-detail-divider {
  width: 1px;
  height: .9em;
  flex: 0 0 auto;
  background: var(--reloop-control-border);
}
</style>
