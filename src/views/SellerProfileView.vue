<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useStore } from 'vuex';

import { sellersApi } from '../api/sellers';
import ItemFactIcon from '../features/item/components/ItemFactIcon.vue';
import ItemPhoto from '../features/item/components/ItemPhoto.vue';
import SellerAvatar from '../features/item/components/SellerAvatar.vue';

const route = useRoute();
const router = useRouter();
const store = useStore();
const seller = ref(null);
const profileStatus = ref('loading');
const listings = ref(null);
const listingStatus = ref('loading');
const sellerUid = computed(() => route.params.id);
const viewerUid = computed(() => store.state.auth.firebaseUid);
const loadedPage = ref(1);
const loadedFilter = ref('');
let profileVersion = 0;
let listingVersion = 0;
const numberFormat = new Intl.NumberFormat('ja-JP');
const listingFilters = [
  { id: 'published', label: '出品中' },
  { id: 'completed', label: '取引完了' },
];
const activeFilter = computed(() => route.query.status === 'completed' ? 'completed' : 'published');
// Keep page numbers within the API's JPA offset limit (12 items per page).
const maxPage = Math.floor(2147483647 / 12) + 1;
const currentPage = computed(() => {
  const page = Number(route.query.page);
  return Number.isSafeInteger(page) && page > 0 && page <= maxPage ? page : 1;
});
const pagePending = computed(() => listingStatus.value === 'loading' && listings.value
  && loadedFilter.value === activeFilter.value && loadedPage.value !== currentPage.value);
const listingTitle = computed(() => activeFilter.value === 'published' ? '出品アイテム' : '取引が完了したアイテム');
const previousItem = computed(() => {
  const previous = router.options.history.state.back;
  if (typeof previous !== 'string' || previous === route.fullPath) return null;
  return router.resolve(previous).name === 'item-detail' ? previous : null;
});

function returnToItem() {
  if (previousItem.value) router.back();
  else router.push({ name: 'item-search' });
}

function showListings(filter, page = 1) {
  if (filter === activeFilter.value && page === currentPage.value) return;
  router.replace({ query: {
    ...route.query,
    status: filter === 'published' ? undefined : filter,
    page: page === 1 ? undefined : String(page),
  } });
}

async function loadProfile() {
  const version = ++profileVersion;
  const uid = sellerUid.value;
  const viewer = viewerUid.value;
  seller.value = null;
  profileStatus.value = 'loading';
  if (!uid || !viewer) return;

  try {
    const response = await sellersApi.getProfile(uid, viewer);
    if (version !== profileVersion) return;
    if (!response || response.uid !== uid) throw new Error('出品者情報の応答形式が不正です。');
    seller.value = response;
    profileStatus.value = 'ready';
  } catch (error) {
    if (version === profileVersion) {
      profileStatus.value = error.status === 404 ? 'missing' : 'error';
    }
  }
}

async function loadListings() {
  const version = ++listingVersion;
  const uid = sellerUid.value;
  const viewer = viewerUid.value;
  const filter = activeFilter.value;
  const page = currentPage.value;
  listingStatus.value = 'loading';
  if (!uid || !viewer) return;

  try {
    const response = await sellersApi.getListings(uid, { status: filter, page }, viewer);
    if (version !== listingVersion) return;
    if (!response || !Array.isArray(response.items)) throw new Error('出品一覧の応答形式が不正です。');

    const lastPage = Math.max(1, response.totalPages);
    if (page > lastPage) {
      showListings(filter, lastPage);
      return;
    }
    listings.value = response;
    loadedFilter.value = filter;
    loadedPage.value = page;
    listingStatus.value = 'ready';
  } catch {
    if (version === listingVersion) listingStatus.value = 'error';
  }
}

watch([sellerUid, viewerUid], () => {
  listings.value = null;
  loadProfile();
}, { immediate: true });
watch([sellerUid, viewerUid, activeFilter, currentPage], loadListings, { immediate: true });
onBeforeUnmount(() => {
  profileVersion++;
  listingVersion++;
});
</script>

<template>
  <div class="seller-profile">
    <button class="back-link" type="button" @click="returnToItem">
      <span aria-hidden="true">←</span> {{ previousItem ? 'アイテム詳細' : 'アイテムを探す' }}
    </button>

    <header v-if="seller" class="profile-header">
      <div class="seller-identity">
        <SellerAvatar v-if="seller.avatarUrl" class="profile-avatar"
          :name="seller.name" :src="seller.avatarUrl" decorative/>
        <span v-else class="profile-avatar avatar-placeholder"><ItemFactIcon name="seller" :size="28"/></span>
        <div>
          <h1>{{ seller.name }}</h1>
          <p v-if="seller.area" class="seller-area"><ItemFactIcon name="area"/>{{ seller.area }}</p>
        </div>
      </div>
      <dl class="seller-stats">
        <div class="seller-stat">
          <dt>出品中</dt>
          <dd>{{ numberFormat.format(seller.activeListingCount) }}<span>件</span></dd>
        </div>
        <div class="seller-stat">
          <dt>取引完了</dt>
          <dd>{{ numberFormat.format(seller.completedTradeCount) }}<span>件</span></dd>
        </div>
      </dl>
      <section v-if="seller.bio" class="seller-bio" aria-labelledby="seller-bio-title">
        <h2 id="seller-bio-title">自己紹介</h2>
        <p>{{ seller.bio }}</p>
      </section>
    </header>
    <div v-else-if="profileStatus === 'loading'" class="profile-header" aria-hidden="true">
      <div class="seller-identity">
        <span class="profile-avatar seller-skeleton skeleton-avatar"/>
        <div class="skeleton-identity">
          <span class="seller-skeleton skeleton-name"/>
          <span class="seller-skeleton skeleton-area"/>
        </div>
      </div>
      <span class="seller-skeleton skeleton-stats"/>
      <div class="seller-bio">
        <span class="seller-skeleton skeleton-area"/>
        <span class="seller-skeleton skeleton-bio"/>
      </div>
    </div>
    <div v-else class="seller-feedback" role="alert">
      <p>{{ profileStatus === 'missing' ? '出品者が見つかりませんでした。' : '出品者情報を読み込めませんでした。' }}</p>
      <button v-if="profileStatus === 'error'" type="button" @click="loadProfile">再読み込み</button>
    </div>

    <section v-if="profileStatus !== 'missing'" class="seller-listings"
      aria-labelledby="seller-listings-title" :aria-busy="listingStatus === 'loading'">
      <h2 id="seller-listings-title">{{ listingTitle }}</h2>
      <div class="listing-toolbar">
        <div class="listing-filters" role="group" aria-label="出品状況で絞り込む">
          <button v-for="filter in listingFilters" :key="filter.id" type="button"
            :aria-pressed="activeFilter === filter.id" @click="showListings(filter.id)">
            {{ filter.label }}
          </button>
        </div>
        <span v-if="listingStatus === 'ready' || pagePending" class="listing-result-count" aria-live="polite">
          {{ numberFormat.format(listings.totalElements) }}件
        </span>
      </div>
      <template v-if="listingStatus === 'loading'">
        <span class="visually-hidden" role="status">出品を読み込み中…</span>
        <ul class="seller-grid seller-grid-skeleton" aria-hidden="true">
          <li v-for="card in 6" :key="card" class="seller-listing-card">
            <div class="seller-listing-image seller-skeleton"/>
            <span class="seller-skeleton skeleton-card-title"/>
          </li>
        </ul>
      </template>
      <div v-else-if="listingStatus === 'error'" class="seller-feedback" role="alert">
        <p>出品一覧を読み込めませんでした。</p>
        <button type="button" @click="loadListings">再読み込み</button>
      </div>
      <p v-else-if="!listings.items.length" class="seller-feedback">
        {{ activeFilter === 'published' ? '出品中のアイテムはありません。' : '取引が完了したアイテムはありません。' }}
      </p>
      <ul v-else class="seller-grid">
        <li v-for="item in listings.items" :key="item.uid" class="seller-listing-card">
          <div class="seller-listing-image">
            <ItemPhoto :item="{ imageUrl: item.coverUrl }" :alt="item.title"/>
            <span class="trade-label" :class="{ exchange: item.tradeType === 'exchange' }">
              {{ item.tradeType === 'exchange' ? '交換' : '無償譲渡' }}
            </span>
          </div>
          <h3>
            <RouterLink v-if="activeFilter === 'published'" class="seller-item-link"
              :to="{ name: 'item-detail', params: { id: item.uid } }">{{ item.title }}</RouterLink>
            <template v-else>{{ item.title }}</template>
          </h3>
        </li>
      </ul>
      <nav v-if="(listingStatus === 'ready' || pagePending) && listings.totalPages > 1" class="seller-pagination" aria-label="出品一覧のページ">
        <button type="button" :disabled="pagePending || currentPage === 1" @click="showListings(activeFilter, currentPage - 1)">前へ</button>
        <span>{{ loadedPage }} / {{ listings.totalPages }}ページ</span>
        <button type="button" :disabled="pagePending || currentPage === listings.totalPages" @click="showListings(activeFilter, currentPage + 1)">次へ</button>
      </nav>
    </section>
  </div>
</template>

<style scoped>
.seller-profile {
  max-width: 940px;
  margin-inline: auto;
}

.back-link {
  display: inline-flex;
  gap: 7px;
  margin-bottom: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  font-size: .87rem;
}

.profile-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 32px;
  padding: clamp(22px, 4vw, 40px);
  border-radius: 20px;
  background-color: #f4eee4;
  background-image:
    linear-gradient(90deg, #fdfbf63d 0%, #fdfbf615 48%, transparent 70%),
    url('../assets/images/seller-profile-cover.webp');
  background-position: center, right center;
  background-size: cover;
}

.seller-identity {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: clamp(14px, 2vw, 22px);
}

.profile-avatar {
  width: clamp(64px, 9vw, 88px);
  height: clamp(64px, 9vw, 88px);
  border: 3px solid rgb(255 253 247 / 50%);
  background-clip: padding-box;
}

.avatar-placeholder {
  display: grid;
  flex: none;
  place-items: center;
  border-radius: 50%;
  background: #dcebdc;
  color: var(--reloop-green);
}

h1 {
  margin: 0;
  font-size: clamp(1.45rem, 3vw, 2rem);
  font-weight: 750;
  overflow-wrap: anywhere;
}

.seller-area {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 5px 0 0;
  color: var(--reloop-muted);
  font-size: .87rem;
}

.seller-stats {
  display: flex;
  align-items: stretch;
  margin: 0;
  padding: 10px 4px;
  border: 1px solid #fff9;
  border-radius: 12px;
  background: #fffdf38c;
  backdrop-filter: blur(5px);
}

.seller-stat {
  display: grid;
  min-width: 96px;
  align-content: center;
  justify-items: start;
  gap: 5px;
  padding-inline: 18px;
}

.seller-stat + .seller-stat {
  border-inline-start: 1px solid #e7ede6;
}

.seller-stat dt {
  color: var(--reloop-muted);
  font-size: .82rem;
  font-weight: 500;
  white-space: nowrap;
}

.seller-stat dd {
  margin: 0;
  color: var(--reloop-ink);
  font-size: 1.55rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.seller-stat dd span {
  margin-inline-start: 3px;
  color: var(--reloop-muted);
  font-size: .78rem;
  font-weight: 400;
}

.seller-listings {
  margin-top: 24px;
}

.seller-bio {
  flex: 0 0 100%;
  padding-top: 16px;
  border-top: 1px solid rgb(255 253 247 / 55%);
}

.seller-bio h2,
.seller-listings h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 750;
}

.seller-bio p {
  margin: 6px 0 0;
  color: var(--reloop-muted);
  font-size: .84rem;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.listing-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin: 11px 0 13px;
}

.listing-result-count {
  color: var(--reloop-muted);
  font-size: .82rem;
  font-variant-numeric: tabular-nums;
}

.listing-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.listing-filters button {
  padding: 5px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 99px;
  background: #fff;
  color: var(--reloop-muted);
  font-size: .8rem;
}

.listing-filters button[aria-pressed='true'] {
  border-color: #c7ddc7;
  background: #e5f0e2;
  color: var(--reloop-green);
  font-weight: 700;
}

.seller-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.seller-listing-card {
  position: relative;
  min-width: 0;
  padding: 6px;
  border-radius: 14px;
  background: #fff;
}

.seller-listing-image {
  position: relative;
  display: grid;
  align-content: center;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
}

.trade-label {
  position: absolute;
  top: 7px;
  left: 7px;
  padding: 3px 7px;
  border-radius: 6px;
  background: #e3f1e4;
  color: #24563a;
  font-size: .73rem;
}

.exchange {
  background: #f6ecd5;
  color: #63461d;
}

h3 {
  margin: 8px 5px 5px;
  font-size: .95rem;
  font-weight: 400;
  overflow-wrap: anywhere;
}

.seller-item-link {
  color: inherit;
  text-decoration: none;
}

.seller-item-link::after {
  position: absolute;
  inset: 0;
  content: '';
}

.seller-skeleton {
  display: block;
  border-radius: 7px;
  background: #e8efe7;
}

.skeleton-avatar {
  border-radius: 50%;
}

.skeleton-identity {
  display: grid;
  gap: 8px;
}

.skeleton-name {
  width: clamp(94px, 18vw, 144px);
  height: 27px;
}

.skeleton-area,
.skeleton-bio,
.skeleton-card-title {
  height: 14px;
}

.skeleton-area {
  width: 76px;
}

.skeleton-stats {
  width: 180px;
  height: 62px;
}

.skeleton-bio {
  width: min(380px, 85%);
  margin-top: 8px;
}

.skeleton-card-title {
  width: 65%;
  margin: 10px 5px 7px;
}

.seller-feedback {
  margin: 0;
  padding: 20px;
  border-radius: 14px;
  background: #fff;
  color: var(--reloop-muted);
}

.seller-feedback p {
  margin: 0 0 6px;
}

.seller-feedback button,
.seller-pagination button {
  padding: 6px 10px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-green);
}

.seller-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
  font-size: .85rem;
}

.seller-pagination button:disabled {
  opacity: .5;
}

@media (max-width: 760px) {
  .seller-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .seller-grid-skeleton > :nth-child(n + 5) {
    display: none;
  }
}

@media (max-width: 480px) {
  .profile-header {
    background-image:
      linear-gradient(90deg, #fdfbf6a6, #fdfbf640),
      url('../assets/images/seller-profile-cover.webp');
    background-position: center, right center;
  }

  .seller-stats {
    flex: 0 0 100%;
  }

  .seller-stat {
    min-width: 0;
    flex: 1;
    padding-inline: 12px;
  }

}
</style>
