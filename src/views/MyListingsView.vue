<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useStore } from 'vuex';

import { itemsApi } from '../api/items';
import { metadataApi } from '../api/metadata';
import ListingSuccessView from '../features/item/components/ListingSuccessView.vue';
import OwnedListingCard from '../features/item/components/OwnedListingCard.vue';
import { useListingCategories } from '../features/item/useListingCategories';

const store = useStore();
const statusFilters = ref([]);
const statusFiltersFailed = ref(false);
const selectedStatus = ref('all');
const page = ref(1);
const listings = ref([]);
const totalPages = ref(0);
const totalElements = ref(0);
const loading = ref(false);
const loadFailed = ref(false);
const relistingUid = ref('');
const relistError = ref('');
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

const categoryLabels = computed(() => new Map(categories.value.map(({ id, label }) => [id, label])));
const visibleListings = computed(() => listings.value.map((listing) => ({
  id: listing.uid,
  name: listing.title,
  type: listing.tradeType,
  category: categoryLabels.value.get(listing.category),
  area: listing.area,
  status: listing.status,
  coverUrl: listing.coverUrl,
})));

async function loadStatusFilters() {
  statusFiltersFailed.value = false;
  try {
    const options = await metadataApi.listListingStatuses();
    if (!Array.isArray(options)) throw new Error('出品状態一覧の形式が正しくありません。');
    statusFilters.value = options;
  } catch {
    statusFiltersFailed.value = true;
  }
}

onMounted(loadStatusFilters);

async function loadListings() {
  const version = ++requestVersion;
  const expectedUid = store.state.auth.firebaseUid;
  const requestedPage = page.value;
  const requestedStatus = selectedStatus.value;
  const isCurrentRequest = () => version === requestVersion
    && expectedUid === store.state.auth.firebaseUid
    && requestedPage === page.value
    && requestedStatus === selectedStatus.value;
  loadFailed.value = false;
  loading.value = Boolean(expectedUid);
  if (!expectedUid) return;

  try {
    const result = await itemsApi.listMine(expectedUid, { status: requestedStatus, page: requestedPage });
    if (!isCurrentRequest()) return;
    if (!result || !Array.isArray(result.items)
      || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0
      || !Number.isSafeInteger(result.totalElements) || result.totalElements < 0) {
      throw new Error('出品一覧の形式が正しくありません。');
    }
    if (page.value > Math.max(1, result.totalPages)) {
      page.value = Math.max(1, result.totalPages);
      return;
    }
    listings.value = result.items;
    totalPages.value = result.totalPages;
    totalElements.value = result.totalElements;
  } catch {
    if (isCurrentRequest()) loadFailed.value = true;
  } finally {
    if (isCurrentRequest()) loading.value = false;
  }
}

watch([() => store.state.auth.firebaseUid, selectedStatus, page], ([uid, status], [previousUid, previousStatus]) => {
  if (uid !== previousUid) {
    relistVersion++;
    relistingUid.value = '';
    relistError.value = '';
    if (relistDialog.value && relistDialog.value.open) relistDialog.value.close();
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
}, { immediate: true });

function selectStatus(status) {
  if (selectedStatus.value === status) return;

  selectedStatus.value = status;
  page.value = 1;
}

async function relistListing(listing) {
  const expectedUid = store.state.auth.firebaseUid;
  if (!expectedUid || relistingUid.value || listing.status !== 'withdrawn') return;

  const version = ++relistVersion;
  const isCurrentRequest = () => version === relistVersion && store.state.auth.firebaseUid === expectedUid;
  relistingUid.value = listing.id;
  relistError.value = '';
  try {
    const result = await itemsApi.relist(listing.id, expectedUid);
    if (!isCurrentRequest() || !relistDialog.value) return;

    if (selectedStatus.value === 'withdrawn') {
      listings.value = listings.value.filter(({ uid }) => uid !== listing.id);
    } else {
      listings.value = listings.value.map((item) =>
        item.uid === listing.id ? { ...item, status: 'published' } : item);
    }
    relistedItem.value = { title: result.title, images: result.images };
    await nextTick();
    if (!isCurrentRequest() || !relistDialog.value) return;

    relistDialog.value.showModal();
    await loadListings();
  } catch (error) {
    if (isCurrentRequest()) {
      relistError.value = (error.type && error.message) || '再出品できませんでした。再度お試しください。';
    }
  } finally {
    if (isCurrentRequest()) relistingUid.value = '';
  }
}

function closeRelistSuccess() {
  relistedItem.value = null;
  if (resultsHeading.value) resultsHeading.value.focus();
}

function statusLabel(status) {
  const option = statusFilters.value.find(({ id }) => id === status);
  return option ? option.label : '';
}
</script>

<template>
  <div class="my-listings">
    <header class="page-heading">
      <h1>出品したアイテム</h1>
      <RouterLink class="primary-button" :to="{ name: 'item-publish' }"><span aria-hidden="true">＋</span> アイテムを出品</RouterLink>
    </header>

    <div class="status-filters" role="group" aria-label="出品状況で絞り込み">
      <button v-for="status in statusFilters" :key="status.id" type="button" :aria-pressed="selectedStatus === status.id" @click="selectStatus(status.id)">
        {{ status.label }}
      </button>
      <p v-if="statusFiltersFailed" class="filter-error" role="status">
        出品状態を読み込めませんでした。
        <button class="retry-button" type="button" @click="loadStatusFilters">再読み込み</button>
      </p>
    </div>

    <section aria-labelledby="my-listings-results" :aria-busy="loading">
      <h2 id="my-listings-results" ref="resultsHeading" class="results-heading" tabindex="-1">アイテム <span v-if="!loadFailed && (!loading || totalElements)">{{ totalElements }}件</span></h2>

      <p v-if="relistError" class="relist-error" role="alert">{{ relistError }}</p>
      <span v-if="loading" class="visually-hidden" role="status">出品を読み込み中…</span>
      <template v-if="loading && !visibleListings.length">
        <div class="listing-results" aria-hidden="true">
          <div v-for="row in 3" :key="row" class="listing-skeleton">
            <span class="skeleton-cover"/>
            <div class="skeleton-text">
              <span class="skeleton-status"/>
              <span class="skeleton-title"/>
              <span class="skeleton-details"/>
            </div>
          </div>
        </div>
      </template>
      <div v-if="loadFailed" class="empty-listings">
        <p role="status">出品一覧を読み込めませんでした。</p>
        <button class="retry-button" type="button" @click="loadListings">再読み込み</button>
      </div>

      <div v-if="visibleListings.length" class="listing-results" :class="{ 'paginated-results': totalPages > 1 }">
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
      <div v-else-if="!loading && !loadFailed" class="empty-listings">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 7h16v14H4zM8 7V4h8v3m-7 5h6"/>
        </svg>
        <p>{{ selectedStatus !== 'all' ? 'この状態の出品はありません。' : 'まだ出品したアイテムはありません。' }}</p>
      </div>
      <nav v-if="totalPages > 1 && !loadFailed" class="listing-pagination" aria-label="出品一覧のページ">
        <button type="button" :disabled="loading || page <= 1" @click="page--">前へ</button>
        <span aria-live="polite">{{ page }} / {{ totalPages }}ページ</span>
        <button type="button" :disabled="loading || page >= totalPages" @click="page++">次へ</button>
      </nav>
    </section>
    <dialog ref="relistDialog" class="relist-dialog" aria-labelledby="relist-success-title" @close="closeRelistSuccess">
      <ListingSuccessView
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
  margin-inline: auto;
}

.page-heading,
.status-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.page-heading {
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

h1,
.results-heading {
  margin: 0;
  font-weight: 750;
}

h1 {
  font-size: clamp(1.55rem, 3vw, 2.15rem);
}

.primary-button {
  display: inline-flex;
  min-height: 43px;
  align-items: center;
  gap: 4px;
  padding: 8px 13px;
  border-radius: 10px;
  background: var(--reloop-green);
  color: #fff;
  font-size: .86rem;
  text-decoration: none;
}

.listing-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 20px;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.listing-pagination span {
  min-width: 9ch;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.listing-pagination button {
  min-height: 38px;
  padding: 6px 14px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-green);
}

.listing-pagination button:hover:not(:disabled) {
  background: #eaf2e8;
}

.listing-pagination button:disabled {
  opacity: .5;
}

.retry-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  text-decoration: underline;
}

.primary-button:hover {
  background: var(--reloop-green-hover);
  color: #fff;
}

.status-filters {
  min-height: 38px;
  margin-bottom: 20px;
}

.filter-error {
  margin: 0;
  align-self: center;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.status-filters > button {
  min-height: 38px;
  padding: 6px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 999px;
  background: #fff;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.status-filters > button[aria-pressed='true'] {
  border-color: #c9ddc9;
  background: #e5f0e2;
  color: var(--reloop-green);
  font-weight: 650;
}

.results-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 1.1rem;
}

.results-heading span {
  color: var(--reloop-muted);
  font-size: .8rem;
  font-weight: 400;
}

.relist-error {
  margin: 0 0 12px;
  color: #983e39;
  font-size: .85rem;
}

.relist-dialog {
  width: min(790px, calc(100% - 24px));
  max-height: calc(100dvh - 24px);
  padding: 0;
  border: 0;
  border-radius: 24px;
  background: #fff;
}

.relist-dialog::backdrop {
  background: #1b332580;
}

.listing-results {
  display: grid;
  gap: 10px;
}

.paginated-results {
  min-height: calc(10 * var(--listing-row-height) + 9 * 10px);
  align-content: start;
  overflow-anchor: none;
}

.listing-skeleton {
  display: grid;
  min-height: var(--listing-row-height);
  grid-template-columns: var(--listing-cover-size) minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 13px;
  border-radius: 14px;
  background: #fff;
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

.skeleton-text {
  display: grid;
  gap: 8px;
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
  to { opacity: .52; }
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
  background: #fff;
  color: var(--reloop-muted);
}

.empty-listings {
  display: grid;
  min-height: 160px;
  place-content: center;
  justify-items: center;
  gap: 8px;
  text-align: center;
}

.empty-listings p {
  margin: 0;
}

</style>
