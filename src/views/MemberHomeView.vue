<script setup>
/**
 * 会員ホームとお気に入り画面
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useStore } from "vuex";

import { itemsApi } from "../api/items";
import FilterDropdown from "../components/FilterDropdown.vue";
import ItemListingGrid from "../features/item/components/ItemListingGrid.vue";
import ListingCategoryStatus from "../features/item/components/ListingCategoryStatus.vue";
import {
  listingSortOptions,
  listingTypes,
} from "../features/item/listingOptions";
import { publishedListingCard } from "../features/item/publishedListingCard";
import { useListingCategories } from "../features/item/useListingCategories";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError, retryFilters } = usePageLoadError();
const route = useRoute();
const store = useStore();
const memberArea = computed(() => store.state.user.profile.area.trim());
const filter = ref(retryFilters ? retryFilters.filter : "all");
const sort = ref(retryFilters ? retryFilters.sort : "newest");
const favoritesOnly = computed(() => route.query.view === "favorites");
const { categories, categoryStatus } = useListingCategories();
watch(
  categoryStatus,
  (status) => {
    if (status === "error")
      showPageLoadError("カテゴリーを読み込めませんでした", {
        filter: filter.value,
        sort: sort.value,
      });
  },
  { immediate: true },
);
const listingFilters = computed(() => [
  { id: "all", label: "すべて" },
  ...listingTypes,
  ...categories.value,
]);

const favorites = computed(() => store.state.favorites);
onMounted(() => {
  if (favoritesOnly.value && favorites.value.status === "error") {
    store.dispatch("favorites/load", store.state.auth.firebaseUid);
  }
});
watch(
  () => favorites.value.status,
  (status) => {
    if (favoritesOnly.value && status === "error") {
      showPageLoadError("お気に入りを読み込めませんでした", {
        filter: filter.value,
        sort: sort.value,
      });
    }
  },
);
const categoryLabels = computed(
  () => new Map(categories.value.map(({ id, label }) => [id, label])),
);
const homeItems = ref([]);
const homeStatus = ref("loading");
const resultArea = ref("");
let requestVersion = 0;

const visibleItems = computed(() => {
  if (!favoritesOnly.value)
    return homeItems.value.map((item) =>
      publishedListingCard(item, categoryLabels.value),
    );

  const matches = favorites.value.items.filter(
    (item) =>
      filter.value === "all" ||
      filter.value === item.tradeType ||
      filter.value === item.category,
  );
  if (sort.value === "oldest") matches.reverse();
  return matches.map((item) =>
    publishedListingCard(item, categoryLabels.value),
  );
});
const listingTitle = computed(() => {
  if (favoritesOnly.value) return "登録したアイテム";
  if (resultArea.value) return "近くのアイテム";
  return sort.value === "oldest" ? "公開中のアイテム" : "新着アイテム";
});

async function loadHomeItems() {
  const version = ++requestVersion;
  const uid = store.state.auth.firebaseUid;
  if (favoritesOnly.value || !uid) return;

  const area = memberArea.value;
  const selection = filter.value;
  const order = sort.value;
  const isCurrent = () =>
    version === requestVersion &&
    uid === store.state.auth.firebaseUid &&
    !favoritesOnly.value &&
    area === memberArea.value &&
    selection === filter.value &&
    order === sort.value;
  const tradeType = listingTypes.some(({ id }) => id === selection)
    ? selection
    : "";
  const query = {
    category: selection === "all" || tradeType ? "" : selection,
    tradeType,
    order,
    page: "1",
  };

  homeItems.value = [];
  resultArea.value = area;
  homeStatus.value = "loading";

  try {
    let result = await itemsApi.searchPublished({ ...query, area }, uid);
    if (!isCurrent()) return;
    if (!result || !Array.isArray(result.items))
      throw new Error("アイテム一覧の応答形式が不正です。");

    if (area && !result.items.length) {
      result = await itemsApi.searchPublished({ ...query, area: "" }, uid);
      if (!isCurrent()) return;
      if (!result || !Array.isArray(result.items))
        throw new Error("アイテム一覧の応答形式が不正です。");
      resultArea.value = "";
    }

    homeItems.value = result.items;
    homeStatus.value = "ready";
  } catch {
    if (isCurrent()) {
      showPageLoadError("アイテム一覧を読み込めませんでした", {
        filter: filter.value,
        sort: sort.value,
      });
      homeStatus.value = "error";
    }
  }
}

watch(
  [() => store.state.auth.firebaseUid, memberArea, filter, sort, favoritesOnly],
  loadHomeItems,
  { immediate: true },
);
onBeforeUnmount(() => {
  requestVersion++;
});
</script>

<template>
  <div>
    <h1 v-if="favoritesOnly" class="mt-0">お気に入り</h1>
    <section
      v-else
      class="member-hero d-flex align-items-center justify-content-between gap-3"
      aria-labelledby="member-title"
    >
      <div>
        <h1 id="member-title" class="m-0 mb-2">
          身近な「ほしい」を見つけよう。
        </h1>
        <p class="m-0">あなたの近くにも、まだ使えるモノがたくさんあります。</p>
      </div>
      <svg
        class="hero-house flex-shrink-0"
        viewBox="0 0 180 108"
        aria-hidden="true"
      >
        <circle cx="49" cy="48" r="43" fill="#a6be98" />
        <circle cx="138" cy="57" r="34" fill="#b4c9a6" />
        <path d="M33 58 91 10l58 48v45H33Z" fill="#f7faf4" />
        <path d="M79 103V68h24v35" fill="#8fa984" />
      </svg>
    </section>

    <div
      class="filters d-flex flex-wrap gap-2"
      role="group"
      aria-label="アイテムの絞り込み"
    >
      <button
        v-for="option in listingFilters"
        :key="option.id"
        type="button"
        class="btn listing-filter rounded-pill"
        :class="{ active: filter === option.id }"
        :aria-pressed="filter === option.id"
        @click="filter = option.id"
      >
        {{ option.label }}
      </button>
    </div>

    <ListingCategoryStatus :status="categoryStatus" />
    <section aria-labelledby="listing-title">
      <div
        class="listing-heading d-flex align-items-center justify-content-between"
      >
        <h2
          id="listing-title"
          class="d-flex flex-wrap align-items-baseline m-0"
        >
          <span>{{ listingTitle }}</span>
          <span
            v-if="!favoritesOnly && resultArea"
            class="listing-area fw-normal text-nowrap"
            >{{ resultArea }}</span
          >
        </h2>
        <FilterDropdown
          id="home-sort"
          v-model="sort"
          label="アイテムの並び順"
          :options="listingSortOptions"
          :show-label="false"
        />
      </div>
      <ItemListingGrid
        v-if="
          favoritesOnly ? favorites.status !== 'error' : homeStatus !== 'error'
        "
        :items="visibleItems"
        two-loading-rows
        :loading="
          favoritesOnly
            ? favorites.status === 'loading'
            : homeStatus === 'loading'
        "
      />
    </section>
  </div>
</template>

<style scoped>
.member-hero {
  min-height: 146px;
  padding: clamp(18px, 3vw, 32px);
  border-radius: 17px;
  background: #e6eedf;
}

.member-hero h1 {
  color: #355535;
  font-size: clamp(1.45rem, 2.45vw, 2.3rem);
  font-weight: 800;
  line-height: 1.3;
}

.member-hero p {
  color: var(--reloop-muted);
  font-size: 0.9rem;
}

.hero-house {
  width: clamp(80px, 14vw, 168px);
}

.filters {
  margin-block: 20px;
}

.listing-filter {
  --bs-btn-padding-y: 7px;
  --bs-btn-padding-x: 14px;
  --bs-btn-font-size: 0.86rem;
  --bs-btn-color: var(--reloop-ink);
  --bs-btn-bg: #fff;
  --bs-btn-border-color: #d7e0d5;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--bs-btn-bg);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-active-color: #fff;
  --bs-btn-active-bg: var(--reloop-green);
  --bs-btn-active-border-color: var(--reloop-green);
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  flex: 1 0 auto;
}

.listing-heading {
  gap: 12px;
  margin-bottom: 13px;
}

.listing-heading h2 {
  gap: 0.35em;
  font-size: clamp(1.2rem, 2vw, 1.65rem);
  font-weight: 750;
}

.listing-area {
  color: var(--reloop-muted);
  font-size: 0.65em;
}

@media (max-width: 420px) {
  .hero-house {
    display: none;
  }
}
</style>
