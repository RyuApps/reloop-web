<script setup>
import { computed } from 'vue';

import { listingTypes } from '../listingOptions';
import { useListingImagePreviews } from '../useListingImagePreviews';

const props = defineProps({
  listing: { type: Object, required: true },
  statusLabel: { type: String, required: true },
  canManage: { type: Boolean, default: true },
});
defineEmits(['withdraw', 'relist']);

const cover = useListingImagePreviews(() => (props.listing.images || []).slice(0, 1));
const coverUrl = computed(() => props.listing.coverUrl || (cover.value.length ? cover.value[0].url : ''));
const tradeLabel = computed(() => {
  const type = listingTypes.find(({ id }) => id === props.listing.type);
  return type ? type.label : '';
});
</script>

<template>
  <article class="owned-listing">
    <div class="listing-cover">
      <img v-if="coverUrl" :src="coverUrl" alt="">
      <span v-else>画像なし</span>
    </div>
    <div class="listing-meta">
      <span class="status-tag" :class="{ active: listing.status === 'active' || listing.status === 'published' }">{{ statusLabel }}</span>
      <h2>{{ listing.name }}</h2>
      <p>{{ [tradeLabel, listing.category, listing.area].filter(Boolean).join(' ・ ') }}</p>
    </div>
    <div v-if="canManage" class="listing-actions">
      <RouterLink class="listing-action" :to="{ name: 'item-edit', params: { id: listing.id } }">編集</RouterLink>
      <button v-if="listing.status === 'active'" type="button" class="listing-action withdraw" @click="$emit('withdraw', listing)">
        出品を取り消す
      </button>
      <button v-else-if="listing.status === 'withdrawn'" type="button" class="listing-action" @click="$emit('relist', listing)">
        再出品する
      </button>
    </div>
  </article>
</template>

<style scoped>
.owned-listing {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  padding: 12px;
  border-radius: 14px;
  background: #fff;
}

.listing-cover {
  display: grid;
  width: 92px;
  aspect-ratio: 1;
  place-items: center;
  overflow: hidden;
  border-radius: 9px;
  background: #f1f3ef;
  color: var(--reloop-muted);
  font-size: .75rem;
}

.listing-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.status-tag {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 6px;
  background: #f0f1ef;
  color: #4e6156;
  font-size: .75rem;
}

.status-tag.active {
  background: #e3f1e4;
  color: #24563a;
}

.listing-meta h2 {
  margin: 5px 0 3px;
  font-size: 1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.listing-meta p {
  margin: 0;
  color: var(--reloop-muted);
  font-size: .82rem;
  overflow-wrap: anywhere;
}

.listing-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.listing-action {
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  padding: 6px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-green);
  font-size: .82rem;
  text-decoration: none;
  white-space: nowrap;
}

.listing-action:hover {
  background: #edf5eb;
  color: var(--reloop-green);
}

.withdraw,
.withdraw:hover {
  color: #983e39;
}

.withdraw:hover {
  background: #fff1ef;
}

@media (max-width: 620px) {
  .owned-listing {
    grid-template-columns: 70px minmax(0, 1fr);
    gap: 10px;
  }

  .listing-cover {
    width: 70px;
  }

  .listing-actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}
</style>
