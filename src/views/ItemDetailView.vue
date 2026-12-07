<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { useRoute, useRouter } from 'vue-router';

import { itemTransactionsApi } from '../api/itemTransactions';
import { itemsApi } from '../api/items';
import ItemDetailGallery from '../features/item/components/ItemDetailGallery.vue';
import ItemDetailSummary from '../features/item/components/ItemDetailSummary.vue';
import ItemListingGrid from '../features/item/components/ItemListingGrid.vue';
import RecommendedItemCard from '../features/item/components/RecommendedItemCard.vue';
import ItemFactIcon from '../features/item/components/ItemFactIcon.vue';
import SellerAvatar from '../features/item/components/SellerAvatar.vue';
import { shippingFeeLabel } from '../features/item/listingHandover';
import { listingConditions } from '../features/item/listingOptions';
import { publishedListingCard } from '../features/item/publishedListingCard';
import { useListingCategories } from '../features/item/useListingCategories';

import { usePageLoadError } from '../router/usePageLoadError';

const { showPageLoadError } = usePageLoadError();
const route = useRoute();
const router = useRouter();
const store = useStore();
const { categories } = useListingCategories();
const transactionUid = computed(() => typeof route.query.transaction === 'string' ? route.query.transaction : '');
const serverItem = ref(null);
const detailStatus = ref('loading');
const numberFormat = new Intl.NumberFormat('ja-JP');
const suggestedListings = ref([]);
const suggestionsLoading = ref(false);
const suggestionLimit = 4;
const categoryLabels = computed(() => new Map(categories.value.map(({ id, label }) => [id, label])));
const suggestions = computed(() => suggestedListings.value.map((listing) => publishedListingCard(listing, categoryLabels.value)));
let detailVersion = 0;

function readLabel(options, code) {
  const option = options.find(({ id }) => id === code);
  return option ? option.label : '—';
}

const item = computed(() => {
  if (!serverItem.value) return null;

  const listing = serverItem.value;
  const [cover] = listing.images || [];
  return {
    id: listing.uid,
    publishedItem: listing.published !== false ? { ...listing, coverUrl: cover && cover.url } : null,
    name: listing.title,
    ownListing: listing.ownListing,
    canContactSeller: listing.canContactSeller,
    sellerUid: listing.sellerUid,
    publishedAt: listing.publishedAt,
    viewCount: listing.viewCount,
    favoriteCount: listing.favoriteCount,
    category: readLabel(categories.value, listing.category),
    condition: readLabel(listingConditions, listing.condition),
    type: listing.tradeType,
    description: listing.description,
    exchangePreference: listing.exchangePreference,
    area: listing.area,
    handoverDetails: listing.handoverDetails,
    isShipping: listing.handoverMethod === 'shipping',
    handoverLabel: listing.handoverMethod === 'shipping' ? '配送' : '直接手渡し',
    shippingFeeLabel: shippingFeeLabel(listing.tradeType, listing.shippingFee),
    seller: listing.sellerName,
    sellerArea: listing.sellerArea,
    sellerActiveListingCount: listing.sellerActiveListingCount,
    sellerCompletedTradeCount: listing.sellerCompletedTradeCount,
    sellerAvatarUrl: listing.sellerAvatarUrl,
    images: listing.images,
  };
});

async function loadSuggestions(listing, expectedUid, isCurrentRequest) {
  suggestionsLoading.value = true;
  const filters = { order: 'newest', page: '1' };

  try {
    const related = await itemsApi.searchPublished({ ...filters, category: listing.category }, expectedUid);
    if (!isCurrentRequest()) return;
    suggestedListings.value = related.items.filter(({ uid }) => uid !== listing.uid).slice(0, suggestionLimit);
  } catch {
    if (!isCurrentRequest()) return;
  }

  try {
    if (suggestedListings.value.length < suggestionLimit) {
      const recent = await itemsApi.searchPublished(filters, expectedUid);
      if (!isCurrentRequest()) return;
      const excluded = new Set([listing.uid, ...suggestedListings.value.map(({ uid }) => uid)]);
      const additional = recent.items.filter(({ uid }) => !excluded.has(uid));
      suggestedListings.value = [...suggestedListings.value, ...additional].slice(0, suggestionLimit);
    }
  } catch {
    // 取得済みの同じカテゴリーの出品を表示する。
  } finally {
    if (isCurrentRequest()) suggestionsLoading.value = false;
  }
}

async function loadDetail() {
  const version = ++detailVersion;
  const expectedUid = store.state.auth.firebaseUid;
  const uid = route.params.id;
  const tradeUid = transactionUid.value;
  const isCurrentRequest = () => version === detailVersion && uid === route.params.id
    && tradeUid === transactionUid.value && expectedUid === store.state.auth.firebaseUid;
  serverItem.value = null;
  suggestedListings.value = [];
  suggestionsLoading.value = false;
  if (!expectedUid || !uid) return;

  detailStatus.value = 'loading';
  try {
    const result = tradeUid
      ? await itemTransactionsApi.getItemDetail(tradeUid, uid, expectedUid)
      : await itemsApi.getPublished(uid, expectedUid);
    if (!isCurrentRequest()) return;
    serverItem.value = result;
    detailStatus.value = 'loaded';
    if (result.published !== false) loadSuggestions(result, expectedUid, isCurrentRequest);
  } catch (error) {
    if (isCurrentRequest()) {
      if (error.status === 404) detailStatus.value = 'missing';
      else showPageLoadError('アイテムを読み込めませんでした');
    }
  }
}

watch([() => route.params.id, transactionUid, () => store.state.auth.firebaseUid], loadDetail, { immediate: true });
onBeforeUnmount(() => { detailVersion++; });

const backPageLabels = {
  'member-home': 'ホーム',
  'item-search': 'アイテムを探す',
  'my-listings': '出品したアイテム',
  'transaction-list': '取引管理',
  'transaction-detail': '取引詳細',
  'item-detail': 'アイテム詳細',
  'seller-profile': '出品者プロフィール',
};

const sellerProfileLink = computed(() => item.value && item.value.sellerUid
  ? { name: 'seller-profile', params: { id: item.value.sellerUid } }
  : undefined);

const previousPage = computed(() => {
  const previous = router.options.history.state.back;
  if (typeof previous !== 'string' || previous === route.fullPath) return null;

  const { name, query } = router.resolve(previous);
  if (!Object.prototype.hasOwnProperty.call(backPageLabels, name)) return null;

  return name === 'member-home' && query.view === 'favorites' ? 'お気に入り' : backPageLabels[name];
});

function goBack() {
  if (previousPage.value) router.back();
  else if (transactionUid.value) router.push({ name: 'transaction-detail', params: { id: transactionUid.value } });
  else router.push({ name: 'item-search' });
}
</script>

<template>
  <div class="item-detail">
    <button class="back-link" type="button" @click="goBack">
      <span aria-hidden="true">←</span> {{ previousPage || (transactionUid ? '取引詳細' : 'アイテムを探す') }}
    </button>

    <template v-if="item">
      <article class="detail-grid" aria-labelledby="item-title">
        <div class="detail-summary">
          <ItemDetailSummary :key="'summary-' + item.id" :item="item"/>
          <section class="detail-seller" aria-labelledby="seller-title">
            <h2 id="seller-title"><ItemFactIcon name="seller"/><span>出品者</span></h2>
            <component :is="sellerProfileLink ? 'RouterLink' : 'div'" class="seller-details" :to="sellerProfileLink">
              <SellerAvatar v-if="item.sellerAvatarUrl" class="seller-initial" :name="item.seller" :src="item.sellerAvatarUrl" decorative/>
              <span v-else class="seller-placeholder" aria-hidden="true"><ItemFactIcon name="seller" :size="20"/></span>
              <div class="seller-text">
                <p class="seller-name">{{ item.seller }}</p>
                <p v-if="item.sellerArea" class="seller-area">{{ item.sellerArea }}</p>
              </div>
              <span v-if="sellerProfileLink" class="seller-arrow" aria-hidden="true">›</span>
            </component>
            <dl v-if="Number.isSafeInteger(item.sellerActiveListingCount) || Number.isSafeInteger(item.sellerCompletedTradeCount)"
              class="seller-trades">
              <div v-if="Number.isSafeInteger(item.sellerActiveListingCount)" class="seller-trade-stat">
                <dt>出品中</dt>
                <dd>{{ numberFormat.format(item.sellerActiveListingCount) }}件</dd>
              </div>
              <div v-if="Number.isSafeInteger(item.sellerCompletedTradeCount)" class="seller-trade-stat">
                <dt>取引完了</dt>
                <dd>{{ numberFormat.format(item.sellerCompletedTradeCount) }}件</dd>
              </div>
            </dl>
          </section>
        </div>

        <ItemDetailGallery :key="'gallery-' + item.id" class="detail-media" :item="item"/>

        <section class="item-description" aria-labelledby="item-description-title">
          <h2 id="item-description-title">アイテムの説明</h2>
          <p>{{ item.description }}</p>
          <template v-if="item.exchangePreference">
            <h3>交換の希望</h3>
            <p>{{ item.exchangePreference }}</p>
          </template>
          <template v-if="item.handoverDetails">
            <h3>受け渡しに関する補足</h3>
            <p>{{ item.handoverDetails }}</p>
          </template>
        </section>
      </article>

      <section v-if="suggestionsLoading || suggestions.length" class="detail-suggestions" aria-labelledby="suggested-items-title">
        <h2 id="suggested-items-title">おすすめのアイテム</h2>
        <ItemListingGrid :items="suggestions" :loading="suggestionsLoading">
          <template #card="{ item: suggestion, favorite, favoriteDisabled, toggleFavorite }">
            <RecommendedItemCard :item="suggestion" :favorite="favorite"
              :favorite-disabled="favoriteDisabled" @favorite="toggleFavorite"/>
          </template>
        </ItemListingGrid>
      </section>
    </template>

    <template v-else-if="detailStatus === 'loading'">
      <span class="visually-hidden" role="status">アイテムを読み込み中…</span>
      <div class="detail-grid detail-skeleton" aria-hidden="true">
        <div class="detail-media skeleton-gallery">
          <span class="skeleton-photo"/>
          <div class="skeleton-thumbnails">
            <span v-for="photo in 3" :key="photo"/>
          </div>
        </div>
        <div class="detail-summary">
          <div class="skeleton-summary">
            <span class="skeleton-tag"/>
            <span class="skeleton-title"/>
            <span class="skeleton-published-at"/>
            <div class="skeleton-facts">
              <div v-for="field in 4" :key="field" class="skeleton-fact">
                <span/><span/>
              </div>
            </div>
            <span class="skeleton-action"/>
            <span class="skeleton-action"/>
            <div class="skeleton-secondary"><span/><span/></div>
          </div>
          <div class="detail-seller">
            <span class="skeleton-seller-heading"/>
            <div class="seller-details"><span class="skeleton-seller-avatar"/><span class="skeleton-seller-name"/></div>
            <div class="seller-trades">
              <div v-for="stat in 2" :key="stat" class="seller-trade-stat">
                <span class="skeleton-seller-heading"/><span class="skeleton-seller-count"/>
              </div>
            </div>
          </div>
        </div>
        <div class="item-description skeleton-description"><span/><span/><span/></div>
      </div>
    </template>

    <section v-else-if="detailStatus === 'missing'" class="unavailable">
      <h1>アイテムが見つかりません</h1>
      <p>アイテム一覧から別の出品をお探しください。</p>
    </section>
  </div>
</template>

<style scoped>

.item-detail {
  --detail-gallery-size: 400px;
  --detail-gallery-card-size: calc(var(--detail-gallery-size) + 24px);
  width: 100%;
  max-width: 940px;
  margin-inline: auto;
}

.back-link {
  display: inline-flex;
  gap: 7px;
  margin-bottom: 10px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  font-size: .87rem;
}

.detail-suggestions {
  display: grid;
  gap: 12px;
  margin-top: clamp(20px, 2.5vw, 30px);
}

.detail-suggestions h2 {
  margin: 0;
  font-size: 1.18rem;
  font-weight: 750;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, var(--detail-gallery-card-size)) minmax(0, 1fr);
  grid-template-areas:
    "visual summary"
    "description description";
  align-items: stretch;
  gap: clamp(14px, 1.8vw, 20px);
}

.detail-summary {
  grid-area: summary;
  display: grid;
  align-content: flex-start;
  gap: clamp(14px, 1.8vw, 20px);
  min-width: 0;
}

.detail-seller {
  padding: clamp(14px, 1.6vw, 20px);
  border-radius: 16px;
  background: #fff;
}

.detail-seller h2 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  color: var(--reloop-placeholder);
  font-size: .88rem;
  font-weight: 500;
}

.seller-details {
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  text-decoration: none;
}

.seller-details .seller-initial {
  width: 44px;
  height: 44px;
}

.seller-placeholder {
  display: grid;
  flex: 0 0 44px;
  height: 44px;
  place-items: center;
  border-radius: 50%;
  background: #e3f1e4;
  color: var(--reloop-green);
}

.seller-text {
  min-width: 0;
  flex: 1;
}

.seller-arrow {
  color: var(--reloop-placeholder);
  font-size: 1.3rem;
  line-height: 1;
}

.seller-trades {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 24px;
  margin: 14px 0 0;
  padding-top: 12px;
  border-top: 1px solid #e7ede6;
  color: var(--reloop-placeholder);
  font-size: .85rem;
}

.seller-trade-stat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.seller-trade-stat + .seller-trade-stat {
  position: relative;
}

.seller-trade-stat + .seller-trade-stat::before {
  position: absolute;
  inset: 2px auto 2px -12px;
  border-left: 1px solid #e7ede6;
  content: '';
}

.seller-trades dt {
  font-weight: 400;
}

.seller-trades dd {
  margin: 0;
  color: var(--reloop-ink);
}

.seller-area,
.seller-name {
  margin: 0;
}

.seller-area {
  color: var(--reloop-placeholder);
  font-size: .8rem;
}

.seller-name {
  font-weight: 700;
  overflow-wrap: anywhere;
}

.detail-media {
  grid-area: visual;
  width: 100%;
  max-width: var(--detail-gallery-card-size);
  box-sizing: border-box;
  align-self: flex-start;
  justify-self: center;
}

.item-description,
.unavailable {
  margin-top: 18px;
  padding: clamp(14px, 2vw, 22px);
  border-radius: 13px;
  background: #fff;
}

.item-description {
  grid-area: description;
  margin-top: 0;
}

.item-description h2 {
  margin: 0;
  font-size: clamp(1.05rem, 1.7vw, 1.32rem);
  font-weight: 750;
}

.item-description h3 {
  margin: 14px 0 0;
  font-size: .95rem;
  font-weight: 700;
}

.item-description p,
.unavailable p {
  margin: 7px 0 0;
  color: var(--reloop-muted);
  line-height: 1.75;
}

.detail-skeleton span {
  display: block;
  border-radius: 6px;
  background: #e8efe7;
}

.skeleton-gallery,
.skeleton-summary {
  border-radius: 16px;
  background: #fff;
}

.skeleton-gallery {
  display: grid;
  justify-items: center;
  gap: clamp(7px, 1vw, 12px);
  padding: clamp(8px, 1vw, 12px);
}

.skeleton-thumbnails {
  display: flex;
  gap: 8px;
}

.skeleton-thumbnails span {
  width: 54px;
  aspect-ratio: 1;
}

.skeleton-gallery .skeleton-photo {
  width: min(100%, var(--detail-gallery-size));
  aspect-ratio: 1;
  justify-self: center;
  border-radius: 10px;
}

.skeleton-summary {
  display: grid;
  align-content: center;
  gap: 10px;
  padding: clamp(14px, 1.6vw, 20px);
}

.skeleton-tag {
  width: 82px;
  height: 24px;
}

.skeleton-title {
  width: 65%;
  height: 25px;
}

.skeleton-published-at {
  width: 42%;
  height: 13px;
}

.skeleton-facts {
  display: grid;
  gap: 11px;
  padding: 12px 0;
  border-top: 1px solid #e7ede6;
}

.skeleton-fact {
  display: flex;
  justify-content: space-between;
}

.skeleton-fact span {
  width: 32%;
  height: 13px;
}

.skeleton-fact span:last-child {
  width: 24%;
}

.skeleton-action {
  height: 44px;
}

.skeleton-secondary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.skeleton-secondary span {
  height: 39px;
}

.skeleton-seller-count {
  width: 24px;
  height: 13px;
}

.skeleton-seller-heading {
  width: 56px;
  height: 15px;
  margin-bottom: 12px;
}

.detail-skeleton .skeleton-seller-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
}

.skeleton-seller-name {
  width: 32%;
  height: 13px;
}

.skeleton-description {
  display: grid;
  gap: 9px;
}

.skeleton-description span {
  width: 75%;
  height: 13px;
}

.skeleton-description span:first-child {
  width: min(38%, 160px);
  height: 20px;
}

.skeleton-description span:last-child {
  width: 48%;
}

@media (max-width: 900px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "visual"
      "summary"
      "description";
  }
}
</style>
