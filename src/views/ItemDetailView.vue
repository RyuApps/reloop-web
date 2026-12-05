<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import ItemListingGrid from '../features/item/components/ItemListingGrid.vue';
import ItemDetailGallery from '../features/item/components/ItemDetailGallery.vue';
import ItemDetailSummary from '../features/item/components/ItemDetailSummary.vue';
import { nearbyListings } from '../features/item/nearbyListings';
import { listingSamples } from '../features/item/listingSamples';

const route = useRoute();
const router = useRouter();
const item = computed(() => listingSamples.find(({ id }) => id === route.params.id));

const nearbyItems = computed(() => item.value ? nearbyListings(item.value, listingSamples) : []);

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
        <ItemDetailSummary class="detail-summary" :item="item"/>

        <ItemDetailGallery class="detail-media" :item="item"/>

        <section class="item-description" aria-labelledby="item-description-title">
          <h2 id="item-description-title">アイテムの説明</h2>
          <p>{{ item.description }}</p>
          <template v-if="item.exchangePreference">
            <h3>交換の希望</h3>
            <p>{{ item.exchangePreference }}</p>
          </template>
        </section>
      </article>

      <section class="related-items" aria-labelledby="related-title">
        <div class="related-heading">
          <h2 id="related-title">近くのおすすめアイテム</h2>
          <RouterLink :to="{ name: 'item-search' }">もっと見る <span aria-hidden="true">›</span></RouterLink>
        </div>
        <ItemListingGrid :items="nearbyItems"/>
      </section>
    </template>

    <section v-else class="unavailable">
      <h1>アイテムが見つかりません</h1>
      <p>アイテム一覧から別の出品をお探しください。</p>
    </section>
  </div>
</template>

<style scoped>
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
