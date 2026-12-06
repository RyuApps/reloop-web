<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { useRoute, useRouter } from 'vue-router';

import { itemsApi } from '../api/items';
import ItemListingGrid from '../features/item/components/ItemListingGrid.vue';
import ItemDetailGallery from '../features/item/components/ItemDetailGallery.vue';
import ItemDetailSummary from '../features/item/components/ItemDetailSummary.vue';
import { nearbyListings } from '../features/item/nearbyListings';
import { listingSamples } from '../features/item/listingSamples';
import { shippingFeeOptions } from '../features/item/listingHandover';
import { listingConditions } from '../features/item/listingOptions';
import { useListingCategories } from '../features/item/useListingCategories';

const route = useRoute();
const router = useRouter();
const store = useStore();
const { categories } = useListingCategories();
const serverItem = ref(null);
const detailStatus = ref('loading');
let detailVersion = 0;
const sample = computed(() => listingSamples.find(({ id }) => id === route.params.id));

function readLabel(options, code) {
  const option = options.find(({ id }) => id === code);
  return option ? option.label : '—';
}

const item = computed(() => {
  if (sample.value) return sample.value;
  if (!serverItem.value) return null;

  const listing = serverItem.value;
  const [cover] = listing.images || [];
  return {
    id: listing.uid,
    publishedItem: { ...listing, coverUrl: cover && cover.url },
    name: listing.title,
    ownListing: listing.ownListing,
    sellerUid: listing.sellerUid,
    publishedAt: listing.publishedAt,
    category: readLabel(categories.value, listing.category),
    condition: readLabel(listingConditions, listing.condition),
    type: listing.tradeType,
    description: listing.description,
    exchangePreference: listing.exchangePreference,
    area: listing.area,
    handoverDetails: listing.handoverDetails,
    isShipping: listing.handoverMethod === 'shipping',
    handoverLabel: listing.handoverMethod === 'shipping' ? '配送' : '直接手渡し',
    shippingFeeLabel: listing.shippingFee ? readLabel(shippingFeeOptions(listing.tradeType), listing.shippingFee) : '',
    seller: listing.sellerName,
    sellerAvatarUrl: listing.sellerAvatarUrl,
    images: listing.images,
  };
});
const nearbyItems = computed(() => sample.value ? nearbyListings(sample.value, listingSamples) : []);

async function loadDetail() {
  const version = ++detailVersion;
  const expectedUid = store.state.auth.firebaseUid;
  const uid = route.params.id;
  const isCurrentRequest = () => version === detailVersion && uid === route.params.id
    && expectedUid === store.state.auth.firebaseUid;
  serverItem.value = null;
  if (sample.value || !expectedUid || !uid) return;

  detailStatus.value = 'loading';
  try {
    const result = await itemsApi.getPublished(uid, expectedUid);
    if (!isCurrentRequest()) return;
    serverItem.value = result;
    detailStatus.value = 'loaded';
  } catch (error) {
    if (isCurrentRequest()) {
      detailStatus.value = error.status === 404 ? 'missing' : 'error';
    }
  }
}

watch([() => route.params.id, () => store.state.auth.firebaseUid], loadDetail, { immediate: true });
onBeforeUnmount(() => { detailVersion++; });

function goBack() {
  const previous = router.options.history.state.back;
  if (typeof previous === 'string') {
    const previousRoute = router.resolve(previous);
    if (['member-home', 'item-search', 'item-detail'].includes(previousRoute.name)) {
      router.back();
      return;
    }
  }
  router.push({ name: 'item-search' });
}
</script>

<template>
  <div class="item-detail">
    <nav class="detail-breadcrumb" aria-label="パンくずリスト">
      <button class="detail-back" type="button" aria-label="戻る" @click="goBack">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 12H5m0 0 6-6m-6 6 6 6"/>
        </svg>
      </button>
      <ol>
        <li><RouterLink :to="{ name: 'member-home' }">ホーム</RouterLink></li>
        <li><RouterLink :to="{ name: 'item-search' }">アイテム一覧</RouterLink></li>
        <li v-if="item" aria-current="page">{{ item.name }}</li>
      </ol>
    </nav>

    <template v-if="item">
      <article class="detail-grid" aria-labelledby="item-title">
        <ItemDetailSummary :key="'summary-' + item.id" class="detail-summary" :item="item"/>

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

      <section v-if="nearbyItems.length" class="related-items" aria-labelledby="related-title">
        <div class="related-heading">
          <h2 id="related-title">近くのおすすめアイテム</h2>
          <RouterLink :to="{ name: 'item-search' }">もっと見る <span aria-hidden="true">›</span></RouterLink>
        </div>
        <ItemListingGrid :items="nearbyItems"/>
      </section>
    </template>

    <template v-else-if="detailStatus === 'loading'">
      <span class="visually-hidden" role="status">アイテムを読み込み中…</span>
      <div class="detail-grid detail-skeleton" aria-hidden="true">
        <div class="detail-media skeleton-gallery">
          <div class="skeleton-thumbnails">
            <span v-for="photo in 3" :key="photo"/>
          </div>
          <span class="skeleton-photo"/>
        </div>
        <div class="detail-summary skeleton-summary">
          <span class="skeleton-tag"/>
          <span class="skeleton-title"/>
          <span class="skeleton-published-at"/>
          <div class="skeleton-facts">
            <div v-for="field in 4" :key="field" class="skeleton-fact">
              <span/><span/>
            </div>
          </div>
          <span class="skeleton-action"/>
          <div class="skeleton-secondary"><span/><span/></div>
          <div class="skeleton-seller"><span/><span/></div>
        </div>
        <div class="item-description skeleton-description"><span/><span/><span/></div>
      </div>
    </template>

    <section v-else class="unavailable">
      <template v-if="detailStatus === 'error'">
        <h1>アイテムを読み込めませんでした</h1>
        <button class="retry-detail" type="button" @click="loadDetail">再読み込み</button>
      </template>
      <template v-else>
        <h1>アイテムが見つかりません</h1>
        <p>アイテム一覧から別の出品をお探しください。</p>
      </template>
    </section>
  </div>
</template>

<style scoped>
.retry-detail {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  text-decoration: underline;
}

.item-detail {
  width: 100%;
  max-width: 1170px;
  margin-inline: auto;
}

.detail-breadcrumb {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.detail-back {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  padding: 0;
  border: 1px solid #dfe6dc;
  border-radius: 9px;
  background: #fff;
  color: var(--reloop-green);
}

.detail-back:hover {
  background: #edf5eb;
}

.detail-breadcrumb ol {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin: 0;
  padding: 0;
  color: var(--reloop-muted);
  font-size: .85rem;
  list-style: none;
}

.detail-breadcrumb li + li::before {
  margin-inline-end: 10px;
  color: #8a9a8f;
  content: '/';
}

.detail-breadcrumb a,
.related-heading a {
  color: var(--reloop-green);
  text-decoration: none;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  grid-template-areas:
    "visual summary"
    "description description";
  align-items: stretch;
  gap: clamp(14px, 1.8vw, 20px);
}

.detail-summary {
  grid-area: summary;
}

.detail-media {
  grid-area: visual;
}

.item-description,
.unavailable {
  margin-top: 18px;
  padding: clamp(14px, 2vw, 22px);
  border: 1px solid #dfe6dc;
  border-radius: 13px;
  background: #fff;
}

.item-description {
  grid-area: description;
  margin-top: 0;
  border: 0;
}

.item-description h2,
.related-heading h2 {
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
  grid-template-columns: clamp(36px, 4.4vw, 54px) minmax(0, 1fr);
  align-items: center;
  gap: clamp(7px, 1vw, 12px);
  padding: clamp(8px, 1vw, 12px);
}

.skeleton-thumbnails {
  display: grid;
  gap: 8px;
}

.skeleton-thumbnails span {
  aspect-ratio: 1;
}

.skeleton-gallery .skeleton-photo {
  width: min(100%, 480px);
  aspect-ratio: 4 / 3;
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

.skeleton-seller {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid #e7ede6;
}

.skeleton-seller span:first-child {
  width: 44px;
  height: 44px;
  border-radius: 50%;
}

.skeleton-seller span:last-child {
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

.related-items {
  margin-top: 24px;
}

.related-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.related-heading a {
  flex: 0 0 auto;
  font-size: .85rem;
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
