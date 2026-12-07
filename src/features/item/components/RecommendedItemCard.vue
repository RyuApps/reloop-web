<script setup>
/**
 * おすすめアイテムカード
 */
import ItemFactIcon from "./ItemFactIcon.vue";
import ItemFavoriteIcon from "./ItemFavoriteIcon.vue";
import ItemPhoto from "./ItemPhoto.vue";
import SellerAvatar from "../../user/components/SellerAvatar.vue";

defineProps({
  item: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  favoriteDisabled: { type: Boolean, default: false },
});
defineEmits(["favorite"]);
</script>

<template>
  <article class="recommendation">
    <div
      class="recommendation-image position-relative d-grid align-content-center overflow-hidden"
    >
      <ItemPhoto :item="item" />
      <span class="trade-label" :class="{ exchange: item.type === 'exchange' }">
        {{ item.type === "exchange" ? "交換" : "無償譲渡" }}
      </span>
      <button
        class="favorite-button d-grid p-0 border-0 rounded-circle bg-white"
        type="button"
        :aria-label="item.name + 'のお気に入り'"
        :aria-pressed="favorite"
        :disabled="favoriteDisabled"
        @click="$emit('favorite')"
      >
        <ItemFavoriteIcon :selected="favorite" :size="17" />
      </button>
    </div>
    <div class="recommendation-copy d-grid gap-1">
      <div
        class="recommendation-heading d-flex align-items-center justify-content-between"
      >
        <h3>
          <RouterLink :to="{ name: 'item-detail', params: { id: item.id } }">{{
            item.name
          }}</RouterLink>
        </h3>
        <SellerAvatar
          v-if="item.seller"
          class="recommendation-avatar"
          :name="item.seller"
          :src="item.sellerAvatarUrl || ''"
        />
      </div>
      <p
        v-if="item.category || item.area"
        class="recommendation-meta d-flex align-items-center gap-2 m-0"
      >
        <span v-if="item.category">
          <ItemFactIcon name="category" :size="13" />
          <span>{{ item.category }}</span>
        </span>
        <span v-if="item.area">
          <ItemFactIcon name="area" :size="13" />
          <span>{{ item.area }}</span>
        </span>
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
  font-size: 0.68rem;
}

.trade-label.exchange {
  background: #f6ecd5;
  color: #63461d;
}

.favorite-button {
  z-index: 2;
  right: 6px;
  width: 28px;
  height: 28px;
  place-items: center;
}

.recommendation-copy {
  grid-template-columns: minmax(0, 1fr);
  padding: 8px 4px 5px;
}

.recommendation-heading {
  min-width: 0;
  min-height: 24px;
  gap: 6px;
}

h3 {
  min-width: 0;
  flex: 1;
  margin: 0;
  overflow: hidden;
  font-size: 0.9rem;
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
  content: "";
}

.recommendation-meta {
  color: var(--reloop-muted);
  font-size: 0.73rem;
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
  font-size: 0.7rem;
}
</style>
