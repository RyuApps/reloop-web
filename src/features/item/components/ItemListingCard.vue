<script setup>
/**
 * アイテム一覧カード
 */
import ItemFactIcon from "./ItemFactIcon.vue";
import ItemFavoriteIcon from "./ItemFavoriteIcon.vue";
import SellerAvatar from "../../user/components/SellerAvatar.vue";
import ItemPhoto from "./ItemPhoto.vue";

defineProps({
  item: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  favoriteDisabled: { type: Boolean, default: false },
});
defineEmits(["favorite"]);
</script>

<template>
  <article class="listing position-relative overflow-hidden">
    <div
      class="listing-media position-relative d-grid align-content-center overflow-hidden"
    >
      <ItemPhoto :item="item" />
      <span
        class="listing-type"
        :class="{ exchange: item.type === 'exchange' }"
      >
        {{ item.type === "exchange" ? "交換" : "無償譲渡" }}
      </span>
      <button
        class="favorite-button d-grid p-0 border-0 rounded-circle bg-white"
        type="button"
        :aria-label="item.name + 'のお気に入り'"
        :aria-pressed="favorite"
        :disabled="favoriteDisabled"
        @click="$emit('favorite', item.id)"
      >
        <ItemFavoriteIcon :selected="favorite" />
      </button>
    </div>
    <div
      class="listing-copy d-flex align-items-center justify-content-between gap-2"
    >
      <div class="listing-text">
        <h3>
          <RouterLink
            class="listing-link text-decoration-none"
            :to="{ name: 'item-detail', params: { id: item.id } }"
          >
            {{ item.name }}
          </RouterLink>
        </h3>
        <p
          v-if="item.category || item.area"
          class="listing-details d-flex align-items-center m-0"
        >
          <span
            v-if="item.category"
            class="listing-detail d-inline-flex align-items-center gap-1"
          >
            <ItemFactIcon name="category" :size="15" />
            <span>{{ item.category }}</span>
          </span>
          <span
            v-if="item.category && item.area"
            class="listing-detail-divider"
            aria-hidden="true"
          />
          <span
            v-if="item.area"
            class="listing-detail listing-detail-area d-inline-flex align-items-center gap-1"
          >
            <ItemFactIcon name="area" :size="15" />
            <span>{{ item.area }}</span>
          </span>
        </p>
      </div>
      <SellerAvatar
        v-if="item.seller"
        :name="item.seller"
        :src="item.sellerAvatarUrl || ''"
      />
    </div>
  </article>
</template>

<style scoped>
.listing {
  min-width: 0;
  padding: 6px;
  border-radius: 14px;
  background: #fff;
}

.listing-media {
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
  font-size: 0.75rem;
  font-weight: 650;
}

.exchange {
  background: #f6ecd5;
  color: #63461d;
}

.favorite-button {
  z-index: 2;
  right: 8px;
  width: 36px;
  height: 36px;
  place-items: center;
  color: var(--reloop-green);
}

.listing-copy {
  padding: 10px 8px 8px;
}

.listing-text {
  min-width: 0;
}

.listing-link {
  color: inherit;
}

.listing-link::after {
  position: absolute;
  z-index: 1;
  inset: 0;
  content: "";
}

h3 {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.listing-details {
  gap: 7px;
  color: var(--reloop-muted);
  font-size: 0.83rem;
}

.listing-detail {
  min-width: 0;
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
  height: 0.9em;
  flex: 0 0 auto;
  background: var(--reloop-control-border);
}
</style>
