<script setup>
/**
 * 自分の出品カード
 */
import { computed } from "vue";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import { listingTypes } from "../listingOptions";
import { useListingImagePreviews } from "../useListingImagePreviews";

const props = defineProps({
  listing: { type: Object, required: true },
  statusLabel: { type: String, required: true },
  canManage: { type: Boolean, default: true },
  canEdit: { type: Boolean, default: false },
  canRelist: { type: Boolean, default: false },
  relisting: { type: Boolean, default: false },
  relistDisabled: { type: Boolean, default: false },
});
defineEmits(["withdraw", "relist"]);

const cover = useListingImagePreviews(() =>
  (props.listing.images || []).slice(0, 1),
);
const coverUrl = computed(
  () =>
    props.listing.coverUrl || (cover.value.length ? cover.value[0].url : ""),
);
const tradeLabel = computed(() => {
  const type = listingTypes.find(({ id }) => id === props.listing.type);
  return type ? type.label : "";
});
</script>

<template>
  <article
    class="owned-listing position-relative"
    :class="{ clickable: canEdit && !canManage }"
  >
    <div class="listing-cover d-grid w-100 overflow-hidden">
      <img v-if="coverUrl" :src="coverUrl" alt="" />
      <span v-else>画像なし</span>
    </div>
    <div class="listing-meta">
      <span
        v-if="statusLabel"
        class="status-tag"
        :class="{
          active: listing.status === 'active' || listing.status === 'published',
        }"
        >{{ statusLabel }}</span
      >
      <h2>{{ listing.name }}</h2>
      <p>
        {{
          [tradeLabel, listing.category, listing.area]
            .filter(Boolean)
            .join(" ・ ")
        }}
      </p>
    </div>
    <div
      v-if="canEdit || canManage || canRelist"
      class="listing-actions d-flex flex-wrap gap-2"
    >
      <RouterLink
        v-if="canEdit || canManage"
        class="listing-action edit-link d-inline-flex align-items-center text-decoration-none text-nowrap gap-1"
        :to="{ name: 'item-edit', params: { id: listing.id } }"
        :aria-label="listing.name + 'の出品内容を編集'"
      >
        編集
        <svg
          viewBox="0 0 20 20"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m8 5 5 5-5 5" />
        </svg>
      </RouterLink>
      <button
        v-if="canManage && listing.status === 'active'"
        type="button"
        class="listing-action withdraw d-inline-flex align-items-center text-decoration-none text-nowrap"
        @click="$emit('withdraw', listing)"
      >
        出品を取り消す
      </button>
      <button
        v-if="canRelist"
        type="button"
        class="listing-action relist-action d-inline-flex align-items-center text-decoration-none text-nowrap justify-content-center text-center"
        :disabled="relistDisabled"
        @click="$emit('relist', listing)"
        :aria-busy="relisting"
      >
        <LoadingButtonContent :loading="relisting"
          >再出品する</LoadingButtonContent
        >
      </button>
    </div>
  </article>
</template>

<style scoped>
.owned-listing {
  display: grid;
  grid-template-columns: var(--listing-cover-size, 88px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  min-height: var(--listing-row-height, 114px);
  padding: 13px;
  border-radius: 14px;
  background: #fff;
}

.listing-cover {
  aspect-ratio: 1;
  place-items: center;
  border-radius: 9px;
  background: #f1f3ef;
  color: var(--reloop-muted);
  font-size: 0.75rem;
}

.listing-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  background: #f0f1ef;
  color: #4e6156;
  font-size: 0.73rem;
  font-weight: 650;
}

.status-tag::before {
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: currentColor;
  content: "";
}

.status-tag.active {
  background: #e3f1e4;
  color: #24563a;
}

.listing-meta h2 {
  margin: 6px 0 4px;
  font-size: 1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.listing-meta p {
  margin: 0;
  color: var(--reloop-muted);
  font-size: 0.82rem;
  overflow-wrap: anywhere;
}

.listing-actions {
  justify-self: end;
}

.listing-action {
  min-height: 38px;
  padding: 6px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-green);
  font-size: 0.82rem;
}

.listing-action:hover {
  background: #edf5eb;
  color: var(--reloop-green);
}

.edit-link {
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.edit-link:hover {
  background: transparent;
}

.clickable .edit-link::after {
  position: absolute;
  inset: 0;
  border-radius: 14px;
  content: "";
}

.clickable .edit-link:focus-visible {
  outline: 0;
}

.clickable .edit-link:focus-visible::after {
  outline: 2px solid var(--reloop-green);
  outline-offset: 2px;
}

.relist-action {
  min-width: 103px;
}

.relist-action:disabled {
  opacity: 0.55;
  cursor: wait;
}

.withdraw,
.withdraw:hover {
  color: #983e39;
}

.withdraw:hover {
  background: #fff1ef;
}

@media (max-width: 600px) {
  .owned-listing {
    grid-template-columns: var(--listing-cover-size, 68px) minmax(0, 1fr);
    gap: 10px;
  }

  .listing-actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}
</style>
