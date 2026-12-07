<script setup>
/**
 * 自分の出品一覧画面
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useStore } from "vuex";

import { itemsApi } from "../api/items";
import { metadataApi } from "../api/metadata";
import ListingSuccessPanel from "../features/item/components/ListingSuccessPanel.vue";
import OwnedListingCard from "../features/item/components/OwnedListingCard.vue";
import { useListingCategories } from "../features/item/useListingCategories";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError, retryFilters } = usePageLoadError();
const store = useStore();
const statusFilters = ref([]);
const selectedStatus = ref(retryFilters ? retryFilters.status : "all");
const page = ref(retryFilters ? retryFilters.page : 1);
const listings = ref([]);
const totalPages = ref(0);
const totalElements = ref(0);
const loading = ref(false);
const loadFailed = ref(false);
const relistingUid = ref("");
const relistError = ref("");
const relistDialog = ref(null);
const relistedItem = ref(null);
const resultsHeading = ref(null);
const { categories } = useListingCategories();
let requestVersion = 0;
let relistVersion = 0;

onBeforeUnmount(() => {
  requestVersion++;
  relistVersion++;
});

const categoryLabels = computed(
  () => new Map(categories.value.map(({ id, label }) => [id, label])),
);
const visibleListings = computed(() =>
  listings.value.map((listing) => ({
    id: listing.uid,
    name: listing.title,
    type: listing.tradeType,
    category: categoryLabels.value.get(listing.category),
    area: listing.area,
    status: listing.status,
    coverUrl: listing.coverUrl,
  })),
);

async function loadStatusFilters() {
  try {
    const options = await metadataApi.listListingStatuses();
    if (!Array.isArray(options))
      throw new Error("出品状態一覧の形式が正しくありません。");
    statusFilters.value = options;
  } catch {
    showPageLoadError("出品状態を読み込めませんでした", {
      status: selectedStatus.value,
      page: page.value,
    });
  }
}

onMounted(loadStatusFilters);

async function loadListings(allowErrorPage = true) {
  const version = ++requestVersion;
  const expectedUid = store.state.auth.firebaseUid;
  const requestedPage = page.value;
  const requestedStatus = selectedStatus.value;
  const isCurrentRequest = () =>
    version === requestVersion &&
    expectedUid === store.state.auth.firebaseUid &&
    requestedPage === page.value &&
    requestedStatus === selectedStatus.value;
  loadFailed.value = false;
  loading.value = Boolean(expectedUid);
  if (!expectedUid) return;

  try {
    const result = await itemsApi.listMine(expectedUid, {
      status: requestedStatus,
      page: requestedPage,
    });
    if (!isCurrentRequest()) return;
    if (
      !result ||
      !Array.isArray(result.items) ||
      !Number.isSafeInteger(result.totalPages) ||
      result.totalPages < 0 ||
      !Number.isSafeInteger(result.totalElements) ||
      result.totalElements < 0
    ) {
      throw new Error("出品一覧の形式が正しくありません。");
    }
    if (page.value > Math.max(1, result.totalPages)) {
      page.value = Math.max(1, result.totalPages);
      return;
    }
    listings.value = result.items;
    totalPages.value = result.totalPages;
    totalElements.value = result.totalElements;
  } catch {
    if (isCurrentRequest()) {
      if (allowErrorPage)
        showPageLoadError("出品一覧を読み込めませんでした", {
          status: requestedStatus,
          page: requestedPage,
        });
      else relistError.value = "再出品後の一覧を更新できませんでした。";
      loadFailed.value = true;
    }
  } finally {
    if (isCurrentRequest()) loading.value = false;
  }
}

watch(
  [() => store.state.auth.firebaseUid, selectedStatus, page],
  ([uid, status], [previousUid, previousStatus]) => {
    if (uid !== previousUid) {
      relistVersion++;
      relistingUid.value = "";
      relistError.value = "";
      if (relistDialog.value && relistDialog.value.open)
        relistDialog.value.close();
      relistedItem.value = null;
    }
    if (uid !== previousUid || status !== previousStatus) {
      listings.value = [];
      totalPages.value = 0;
      totalElements.value = 0;
    }
    if (previousUid && uid !== previousUid && page.value !== 1) {
      requestVersion++;
      page.value = 1;
    } else {
      loadListings();
    }
  },
  { immediate: true },
);

function selectStatus(status) {
  if (selectedStatus.value === status) return;

  selectedStatus.value = status;
  page.value = 1;
}

async function relistListing(listing) {
  const expectedUid = store.state.auth.firebaseUid;
  if (!expectedUid || relistingUid.value || listing.status !== "withdrawn")
    return;

  const version = ++relistVersion;
  const isCurrentRequest = () =>
    version === relistVersion && store.state.auth.firebaseUid === expectedUid;
  relistingUid.value = listing.id;
  relistError.value = "";
  try {
    const result = await itemsApi.relist(listing.id, expectedUid);
    if (!isCurrentRequest() || !relistDialog.value) return;

    if (selectedStatus.value === "withdrawn") {
      listings.value = listings.value.filter(({ uid }) => uid !== listing.id);
    } else {
      listings.value = listings.value.map((item) =>
        item.uid === listing.id ? { ...item, status: "published" } : item,
      );
    }
    relistedItem.value = { title: result.title, images: result.images };
    await nextTick();
    if (!isCurrentRequest() || !relistDialog.value) return;

    relistDialog.value.showModal();
    await loadListings(false);
  } catch (error) {
    if (isCurrentRequest()) {
      relistError.value =
        (error.type && error.message) ||
        "再出品できませんでした。再度お試しください。";
    }
  } finally {
    if (isCurrentRequest()) relistingUid.value = "";
  }
}

function closeRelistSuccess() {
  relistedItem.value = null;
  if (resultsHeading.value) resultsHeading.value.focus();
}

function statusLabel(status) {
  const option = statusFilters.value.find(({ id }) => id === status);
  return option ? option.label : "";
}
</script>

<template>
  <div class="my-listings mx-auto">
    <header
      class="page-heading d-flex flex-wrap align-items-center justify-content-between"
    >
      <h1 class="m-0">出品したアイテム</h1>
      <RouterLink
        class="primary-button btn d-inline-flex align-items-center gap-1"
        :to="{ name: 'item-publish' }"
      >
        <span aria-hidden="true">＋</span> アイテムを出品</RouterLink
      >
    </header>

    <div
      class="status-filters d-flex flex-wrap"
      role="group"
      aria-label="出品状況で絞り込み"
    >
      <button
        v-for="status in statusFilters"
        :key="status.id"
        type="button"
        class="btn status-filter rounded-pill"
        :class="{ active: selectedStatus === status.id }"
        :aria-pressed="selectedStatus === status.id"
        @click="selectStatus(status.id)"
      >
        {{ status.label }}
      </button>
    </div>

    <section aria-labelledby="my-listings-results" :aria-busy="loading">
      <h2
        id="my-listings-results"
        ref="resultsHeading"
        class="results-heading d-flex align-items-center gap-2 mt-0 mx-0"
        tabindex="-1"
      >
        アイテム
        <span v-if="!loadFailed && (!loading || totalElements)"
          >{{ totalElements }}件</span
        >
      </h2>

      <p v-if="relistError" class="relist-error" role="alert">
        {{ relistError }}
      </p>
      <span v-if="loading" class="visually-hidden" role="status"
        >出品を読み込み中…</span
      >
      <template v-if="loading && !visibleListings.length">
        <div class="listing-results d-grid" aria-hidden="true">
          <div
            v-for="row in 3"
            :key="row"
            class="listing-skeleton d-grid align-items-center bg-white"
          >
            <span class="skeleton-cover" />
            <div class="skeleton-text d-grid gap-2">
              <span class="skeleton-status" />
              <span class="skeleton-title" />
              <span class="skeleton-details" />
            </div>
          </div>
        </div>
      </template>

      <div
        v-if="visibleListings.length"
        class="listing-results d-grid"
        :class="{ 'paginated-results': totalPages > 1 }"
      >
        <OwnedListingCard
          v-for="listing in visibleListings"
          :key="listing.id"
          :listing="listing"
          :status-label="statusLabel(listing.status)"
          :can-manage="false"
          :can-edit="listing.status === 'published'"
          :can-relist="listing.status === 'withdrawn'"
          :relisting="relistingUid === listing.id"
          :relist-disabled="Boolean(relistingUid)"
          @relist="relistListing"
        />
      </div>
      <div
        v-else-if="!loading && !loadFailed"
        class="empty-listings d-grid gap-2 text-center bg-white"
      >
        <svg
          viewBox="0 0 24 24"
          width="28"
          height="28"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 7h16v14H4zM8 7V4h8v3m-7 5h6" />
        </svg>
        <p class="m-0">
          {{
            selectedStatus !== "all"
              ? "この状態の出品はありません。"
              : "まだ出品したアイテムはありません。"
          }}
        </p>
      </div>
      <nav
        v-if="totalPages > 1 && !loadFailed"
        class="listing-pagination d-flex align-items-center justify-content-center"
        aria-label="出品一覧のページ"
      >
        <button
          type="button"
          class="btn pagination-button"
          :disabled="loading || page <= 1"
          @click="page--"
        >
          前へ
        </button>
        <span class="text-center" aria-live="polite"
          >{{ page }} / {{ totalPages }}ページ</span
        >
        <button
          type="button"
          class="btn pagination-button"
          :disabled="loading || page >= totalPages"
          @click="page++"
        >
          次へ
        </button>
      </nav>
    </section>
    <dialog
      ref="relistDialog"
      class="relist-dialog p-0 border-0 bg-white"
      aria-labelledby="relist-success-title"
      @close="closeRelistSuccess"
    >
      <ListingSuccessPanel
        v-if="relistedItem"
        title-id="relist-success-title"
        heading="再出品が完了しました"
        message="出品ありがとうございます。"
        :item-name="relistedItem.title"
        :images="relistedItem.images"
        action-label="閉じる"
        in-dialog
        @action="relistDialog.close()"
      />
    </dialog>
  </div>
</template>

<style scoped>
.my-listings {
  --listing-cover-size: 88px;
  --listing-row-height: 114px;
  max-width: 980px;
}

.page-heading,
.status-filters {
  gap: 10px;
}

.page-heading {
  margin-bottom: 20px;
}

h1,
.results-heading {
  font-weight: 750;
}

h1 {
  font-size: clamp(1.55rem, 3vw, 2.15rem);
}

.primary-button {
  --bs-btn-padding-y: 8px;
  --bs-btn-padding-x: 13px;
  --bs-btn-border-radius: 10px;
  --bs-btn-font-size: 0.86rem;
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-bg: var(--reloop-green-hover);
  --bs-btn-hover-color: #fff;
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  min-height: 43px;
}

.listing-pagination {
  gap: 14px;
  margin-top: 20px;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.listing-pagination span {
  min-width: 9ch;
  font-variant-numeric: tabular-nums;
}

.pagination-button,
.status-filter {
  --bs-btn-padding-y: 6px;
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-bg: #fff;
  --bs-btn-hover-bg: #eaf2e8;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-font-size: 0.85rem;
  min-height: 38px;
}

.pagination-button {
  --bs-btn-padding-x: 14px;
  --bs-btn-border-radius: 8px;
  --bs-btn-color: var(--reloop-green);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-disabled-opacity: 0.5;
}

.status-filters {
  min-height: 38px;
  margin-bottom: 20px;
}

.status-filter {
  --bs-btn-padding-x: 12px;
  --bs-btn-color: var(--reloop-muted);
  --bs-btn-active-color: var(--reloop-green);
  --bs-btn-active-bg: #e5f0e2;
  --bs-btn-active-border-color: #c9ddc9;
}

.status-filter.active {
  font-weight: 650;
}

.primary-button,
.pagination-button,
.status-filter {
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.results-heading {
  margin-bottom: 12px;
  font-size: 1.1rem;
}

.results-heading span {
  color: var(--reloop-muted);
  font-size: 0.8rem;
  font-weight: 400;
}

.relist-error {
  margin: 0 0 12px;
  color: #983e39;
  font-size: 0.85rem;
}

.relist-dialog {
  width: min(790px, calc(100% - 24px));
  max-height: calc(100dvh - 24px);
  border-radius: 24px;
}

.relist-dialog::backdrop {
  background: #1b332580;
}

.listing-results {
  gap: 10px;
}

.paginated-results {
  min-height: calc(10 * var(--listing-row-height) + 9 * 10px);
  align-content: start;
  overflow-anchor: none;
}

.listing-skeleton {
  min-height: var(--listing-row-height);
  grid-template-columns: var(--listing-cover-size) minmax(0, 1fr);
  gap: 16px;
  padding: 13px;
  border-radius: 14px;
}

.skeleton-cover,
.skeleton-text span {
  display: block;
  border-radius: 6px;
  background: #eaf0e9;
  animation: skeleton-pulse 1.6s ease-in-out infinite alternate;
}

.skeleton-cover {
  aspect-ratio: 1;
  border-radius: 9px;
}

.skeleton-status {
  width: 52px;
  height: 16px;
}

.skeleton-title {
  width: min(62%, 220px);
  height: 15px;
}

.skeleton-details {
  width: min(75%, 280px);
  height: 10px;
}

@keyframes skeleton-pulse {
  to {
    opacity: 0.52;
  }
}

@media (max-width: 600px) {
  .my-listings {
    --listing-cover-size: 68px;
    --listing-row-height: 124px;
  }

  .listing-skeleton {
    gap: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-cover,
  .skeleton-text span {
    animation: none;
  }
}

.empty-listings {
  padding: 14px;
  border-radius: 12px;
  color: var(--reloop-muted);
  min-height: 160px;
  place-content: center;
  justify-items: center;
}
</style>
