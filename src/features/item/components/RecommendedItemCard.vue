<script setup>
import ItemFactIcon from './ItemFactIcon.vue';
import ItemFavoriteIcon from './ItemFavoriteIcon.vue';
import ItemPhoto from './ItemPhoto.vue';
import SellerAvatar from './SellerAvatar.vue';

defineProps({
  item: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  favoriteDisabled: { type: Boolean, default: false },
});
defineEmits(['favorite']);
</script>

<template>
  <article class="recommendation">
    <div class="recommendation-image">
      <ItemPhoto :item="item"/>
      <span class="trade-label" :class="{ exchange: item.type === 'exchange' }">
        {{ item.type === 'exchange' ? '交換' : '無償譲渡' }}
      </span>
      <button class="favorite-button" type="button" :aria-label="item.name + 'のお気に入り'"
        :aria-pressed="favorite" :disabled="favoriteDisabled" @click="$emit('favorite')">
        <ItemFavoriteIcon :selected="favorite" :size="17"/>
      </button>
    </div>
    <div class="recommendation-copy">
      <div class="recommendation-heading">
        <h3><RouterLink :to="{ name: 'item-detail', params: { id: item.id } }">{{ item.name }}</RouterLink></h3>
        <SellerAvatar v-if="item.seller" class="recommendation-avatar" :name="item.seller" :src="item.sellerAvatarUrl || ''"/>
      </div>
      <p v-if="item.category || item.area" class="recommendation-meta">
        <span v-if="item.category"><ItemFactIcon name="category" :size="13"/><span>{{ item.category }}</span></span>
        <span v-if="item.area"><ItemFactIcon name="area" :size="13"/><span>{{ item.area }}</span></span>
      </p>
    </div>
  </article>
</template>

<style scoped>
.recommendation {
  position: relative;
  min-width: 0;
  padding: 6px;
  border-radius: 14px;
  background: #fff;
}

.recommendation-image {
  position: relative;
  display: grid;
  align-content: center;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: #e9e2d8;
}

.trade-label,
.favorite-button {
  position: absolute;
  top: 6px;
}

.trade-label {
  left: 6px;
  padding: 3px 6px;
  border-radius: 6px;
  background: #e3f1e4;
  color: #24563a;
  font-size: .68rem;
}

.trade-label.exchange {
  background: #f6ecd5;
  color: #63461d;
}

.favorite-button {
  z-index: 2;
  right: 6px;
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #fff;
}

.recommendation-copy {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  padding: 8px 4px 5px;
}

.recommendation-heading {
  display: flex;
  min-width: 0;
  min-height: 24px;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

h3 {
  min-width: 0;
  flex: 1;
  margin: 0;
  overflow: hidden;
  font-size: .9rem;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

h3 a {
  color: inherit;
  text-decoration: none;
}

h3 a::after {
  position: absolute;
  z-index: 1;
  inset: 0;
  content: '';
}

.recommendation-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--reloop-muted);
  font-size: .73rem;
}

.recommendation-meta > span {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 3px;
}

.recommendation-meta > span > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recommendation-meta svg {
  flex: none;
}

.recommendation-avatar {
  width: 24px;
  height: 24px;
  font-size: .7rem;
}
</style>
