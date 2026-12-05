<script setup>
import { computed, nextTick, ref } from 'vue';
import { useStore } from 'vuex';

import OwnedListingCard from '../features/item/components/OwnedListingCard.vue';

const store = useStore();
const statuses = [
  { id: 'all', label: 'すべて' },
  { id: 'active', label: '出品中' },
  { id: 'in-progress', label: '取引中' },
  { id: 'completed', label: '取引完了' },
  { id: 'withdrawn', label: '取り消し済み' },
];
const selectedStatus = ref('all');
const notice = ref('');
const pendingListing = ref(null);
const confirmation = ref(null);
const resultsHeading = ref(null);

const listings = computed(() => store.state.previewListings);
const visibleListings = computed(() => listings.value
  .filter(({ status }) => selectedStatus.value === 'all' || status === selectedStatus.value)
  .reverse());

function statusLabel(status) {
  const option = statuses.find(({ id }) => id === status);
  return option ? option.label : '';
}

function askToWithdraw(listing) {
  pendingListing.value = listing;
  confirmation.value.showModal();
}

async function updateStatus(listing, status) {
  if (listing.status === status) return;

  store.commit('setPreviewListingStatus', { id: listing.id, status });
  if (listing.status !== status) return;

  notice.value = status === 'withdrawn' ? '出品を取り消しました。' : '再出品しました。';
  await nextTick();
  if (resultsHeading.value) resultsHeading.value.focus();
}

function withdrawListing() {
  const listing = pendingListing.value;
  pendingListing.value = null;
  confirmation.value.close();
  if (listing) updateStatus(listing, 'withdrawn');
}
</script>

<template>
  <div class="my-listings">
    <header class="page-heading">
      <h1>出品したアイテム</h1>
      <RouterLink class="primary-button" :to="{ name: 'item-publish' }"><span aria-hidden="true">＋</span> アイテムを出品</RouterLink>
    </header>

    <div class="status-filters" role="group" aria-label="出品状況で絞り込み">
      <button v-for="status in statuses" :key="status.id" type="button" :aria-pressed="selectedStatus === status.id" @click="selectedStatus = status.id">
        {{ status.label }}
      </button>
    </div>

    <section aria-labelledby="my-listings-results">
      <h2 id="my-listings-results" ref="resultsHeading" class="results-heading" tabindex="-1">アイテム <span>{{ visibleListings.length }}件</span></h2>
      <p v-if="notice" class="listing-notice" role="status">{{ notice }}</p>

      <div v-if="visibleListings.length" class="listing-results">
        <OwnedListingCard
          v-for="listing in visibleListings"
          :key="listing.id"
          :listing="listing"
          :status-label="statusLabel(listing.status)"
          @withdraw="askToWithdraw"
          @relist="updateStatus($event, 'active')"
        />
      </div>
      <div v-else class="empty-listings">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 7h16v14H4zM8 7V4h8v3m-7 5h6"/>
        </svg>
        <p>{{ listings.length ? 'この状態の出品はありません。' : 'まだ出品したアイテムはありません。' }}</p>
      </div>
    </section>

    <dialog ref="confirmation" class="withdraw-dialog" aria-labelledby="withdraw-title" @close="pendingListing = null">
      <h2 id="withdraw-title">出品を取り消しますか？</h2>
      <p v-if="pendingListing">「{{ pendingListing.name }}」の出品を取り消します。</p>
      <div class="dialog-actions">
        <button type="button" autofocus @click="confirmation.close()">戻る</button>
        <button type="button" class="confirm-withdraw" @click="withdrawListing">取り消す</button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.my-listings {
  max-width: 980px;
  margin-inline: auto;
}

.page-heading,
.status-filters,
.dialog-actions {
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
.results-heading,
.withdraw-dialog h2 {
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

.primary-button:hover {
  background: var(--reloop-green-hover);
  color: #fff;
}

.status-filters {
  margin-bottom: 20px;
}

.status-filters button {
  min-height: 38px;
  padding: 6px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 999px;
  background: #fff;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.status-filters button[aria-pressed='true'] {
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

.listing-results {
  display: grid;
  gap: 10px;
}

.listing-notice,
.empty-listings {
  padding: 14px;
  border-radius: 12px;
  background: #fff;
  color: var(--reloop-muted);
}

.listing-notice {
  font-size: .85rem;
}

.empty-listings {
  display: grid;
  min-height: 160px;
  place-content: center;
  justify-items: center;
  gap: 8px;
  text-align: center;
}

.empty-listings p,
.withdraw-dialog p {
  margin: 0;
}

.withdraw-dialog {
  width: min(calc(100% - 32px), 420px);
  padding: 22px;
  border: 0;
  border-radius: 14px;
  color: var(--reloop-ink);
}

.withdraw-dialog::backdrop {
  background: #1b332573;
}

.withdraw-dialog h2 {
  margin-bottom: 8px;
  font-size: 1.15rem;
}

.dialog-actions {
  justify-content: flex-end;
  margin-top: 18px;
}

.dialog-actions button {
  min-height: 40px;
  padding: 6px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-ink);
}

.dialog-actions .confirm-withdraw {
  border-color: #983e39;
  background: #983e39;
  color: #fff;
}
</style>
