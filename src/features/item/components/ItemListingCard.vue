<script setup>
import defaultPhoto from '../../../assets/images/sample-items.jpg';
import additionalPhoto from '../../../assets/images/sample-items-additional.jpg';
import thirdPhoto from '../../../assets/images/sample-items-third.jpg';

defineProps({
  item: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
});
defineEmits(['favorite']);
const photos = { additional: additionalPhoto, third: thirdPhoto };
</script>

<template>
  <article class="listing">
    <div class="listing-media">
      <div
        class="listing-photo"
        :style="{ backgroundImage: 'url(' + (photos[item.photoSet] || defaultPhoto) + ')', backgroundPosition: item.position }"
      />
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
        <svg viewBox="0 0 24 24" width="20" height="20" :fill="favorite ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
          <path d="M12 20S4 15 4 9.5a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8C20 15 12 20 12 20Z"/>
        </svg>
      </button>
    </div>
    <div class="listing-copy">
      <div>
        <h3>{{ item.name }}</h3>
        <p>{{ item.area }}</p>
      </div>
      <span
        v-if="item.seller"
        class="seller-avatar"
        role="img"
        :aria-label="'出品者：' + item.seller"
        :title="item.seller"
      >{{ item.seller.charAt(0) }}</span>
    </div>
  </article>
</template>

<style scoped>
.listing {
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

.listing-photo {
  width: 100%;
  aspect-ratio: 1;
  background-size: 300% 200%;
  background-repeat: no-repeat;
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

.seller-avatar {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: #e3f1e4;
  color: #24563a;
  font-size: 1rem;
  font-weight: 650;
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
