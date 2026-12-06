<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';

import ItemApplicationDialog from './ItemApplicationDialog.vue';
import ItemFactIcon from './ItemFactIcon.vue';
import ItemReportDialog from './ItemReportDialog.vue';
import ItemFavoriteIcon from './ItemFavoriteIcon.vue';
import SellerAvatar from './SellerAvatar.vue';

const props = defineProps({ item: { type: Object, required: true } });
const store = useStore();
const publishedAtFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const publishedAt = computed(() => {
  if (!props.item.publishedAt) return '';
  const date = new Date(props.item.publishedAt);
  return Number.isNaN(date.getTime()) ? '' : publishedAtFormat.format(date);
});
const isExchange = computed(() => props.item.type === 'exchange');
const canReport = computed(() => {
  const account = store.state.auth.account;
  const item = props.item;
  if (!item.publishedItem || !account || item.ownListing !== false) return false;
  return !item.sellerUid || (Boolean(account.uid) && account.uid !== item.sellerUid);
});
const favorites = computed(() => store.state.favorites);
const favorite = computed(() => props.item.publishedItem
  ? favorites.value.items.some(({ uid }) => uid === props.item.id)
  : store.state.favoriteIds.includes(props.item.id));

function toggleFavorite() {
  if (props.item.publishedItem) store.dispatch('favorites/toggle', props.item.publishedItem);
  else store.commit('toggleFavorite', props.item.id);
}
const applicationOpen = ref(false);
const reportOpen = ref(false);
const reported = ref(false);

function onReported() {
  reportOpen.value = false;
  reported.value = true;
}
const applicationNotice = ref('');

function onApplicationSubmitted(alreadyApplied) {
  applicationOpen.value = false;
  applicationNotice.value = alreadyApplied ? 'このアイテムには申し込み済みです。' : '申し込みを送信しました。';
}
const shareNotice = ref('');

async function shareItem() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    shareNotice.value = 'リンクをコピーしました。';
  } catch {
    shareNotice.value = 'リンクをコピーできませんでした。';
  }
}
</script>

<template>
  <div class="detail-copy">
    <div class="item-status">
      <span class="trade-tag" :class="{ exchange: isExchange }">{{ isExchange ? '物々交換' : '無償譲渡' }}</span>
      <span class="available">受付中</span>
    </div>
    <h1 id="item-title">{{ item.name }}</h1>
    <p v-if="publishedAt" class="published-at">
      <ItemFactIcon name="clock"/>
      <span><time :datetime="item.publishedAt">{{ publishedAt }}</time>に出品</span>
    </p>

    <dl class="item-facts">
      <div>
        <dt><ItemFactIcon name="condition"/><span>アイテムの状態</span></dt>
        <dd>{{ item.condition }}</dd>
      </div>
      <div>
        <dt><ItemFactIcon name="area"/><span>受け渡しエリア</span></dt>
        <dd>{{ item.area }}</dd>
      </div>
      <div>
        <dt><ItemFactIcon :name="item.isShipping ? 'shipping' : 'handover'"/><span>受け渡し方法</span></dt>
        <dd>{{ item.handoverLabel || '直接引き取り' }}</dd>
      </div>
      <div v-if="item.shippingFeeLabel">
        <dt><ItemFactIcon name="fee"/><span>送料の負担</span></dt>
        <dd>{{ item.shippingFeeLabel }}</dd>
      </div>
      <div>
        <dt><ItemFactIcon name="category"/><span>カテゴリー</span></dt>
        <dd>{{ item.category }}</dd>
      </div>
    </dl>

    <button
      v-if="item.publishedItem && !item.ownListing"
      type="button"
      class="request-button"
      :disabled="Boolean(applicationNotice)"
      @click="applicationOpen = true"
    >
      {{ applicationNotice ? '申し込み済み' : isExchange ? '交換を申し込む' : '譲渡を申し込む' }}
    </button>
    <p v-if="applicationNotice" class="action-notice" role="status">{{ applicationNotice }}</p>
    <ItemApplicationDialog
      v-if="applicationOpen"
      :item="item"
      @cancel="applicationOpen = false"
      @submitted="onApplicationSubmitted"
    />

    <div class="secondary-actions">
      <button
        type="button"
        :aria-pressed="favorite"
        :disabled="item.publishedItem && (favorites.status !== 'ready' || favorites.pending)"
        @click="toggleFavorite"
      >
        <ItemFavoriteIcon :selected="favorite" :size="18"/>
        お気に入り
      </button>
      <button type="button" @click="shareItem">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M8 16 17 7M10 7h7v7"/>
        </svg>
        シェア
      </button>
    </div>
    <p v-if="shareNotice" class="action-notice" role="status">{{ shareNotice }}</p>

    <section class="seller" aria-labelledby="seller-title">
      <h2 id="seller-title"><ItemFactIcon name="seller"/><span>出品者</span></h2>
      <div class="seller-details">
        <SellerAvatar class="seller-initial" :name="item.seller" :src="item.sellerAvatarUrl || ''" decorative/>
        <div>
          <p class="seller-name">{{ item.seller }}</p>
          <p class="seller-area">{{ item.area }}</p>
        </div>
      </div>
    </section>

    <div v-if="canReport" class="report-action">
      <p v-if="reported" role="status">通報を受け付けました。</p>
      <button v-else type="button" @click="reportOpen = true">このアイテムを通報する</button>
    </div>
    <ItemReportDialog v-if="canReport && reportOpen" :item="item" @close="reportOpen = false" @reported="onReported"/>
  </div>
</template>

<style scoped>
.detail-copy {
  min-width: 0;
  padding: clamp(14px, 1.6vw, 20px);
  border-radius: 16px;
  background: #fff;
}

.item-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.trade-tag {
  padding: 5px 10px;
  border-radius: 7px;
  background: #e3f1e4;
  color: #24563a;
  font-size: .8rem;
  font-weight: 650;
}

.trade-tag.exchange {
  background: #f6ecd5;
  color: #63461d;
}

.available {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #4f7254;
  font-size: .83rem;
}

.available::before {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #729771;
  content: '';
}

h1 {
  margin: 0 0 12px;
  font-size: clamp(1.3rem, 1.85vw, 1.75rem);
  font-weight: 650;
  overflow-wrap: anywhere;
}

.published-at,
.seller h2 {
  display: flex;
  align-items: center;
  gap: 6px;
}

.published-at {
  margin: -6px 0 12px;
  color: var(--reloop-muted);
  font-size: .83rem;
}

.item-facts,
.seller {
  border-top: 1px solid #e7ede6;
}

.item-facts {
  display: grid;
  gap: 7px;
  margin: 0 0 13px;
  padding: 11px 0 0;
}

.item-facts div {
  display: grid;
  grid-template-columns: minmax(7.5em, 1fr) minmax(0, 1.6fr);
  gap: 10px;
  font-size: .9rem;
}

dt {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: var(--reloop-muted);
  font-weight: 500;
}

dt svg {
  flex: 0 0 auto;
  margin-top: 2px;
}

dd {
  margin: 0;
  text-align: right;
}

.request-button {
  width: 100%;
  min-height: 44px;
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  background: var(--reloop-green);
  color: #fff;
  font-weight: 700;
}

.request-button:disabled {
  opacity: .65;
}

.request-button:hover:not(:disabled) {
  background: var(--reloop-green-hover);
}

.secondary-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
}

.secondary-actions button {
  display: flex;
  min-height: 39px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px;
  border: 1px solid #d7e1d4;
  border-radius: 10px;
  background: #fff;
  color: var(--reloop-green);
  font-size: .83rem;
}

.secondary-actions button:hover,
.secondary-actions button[aria-pressed='true'] {
  background: #edf5eb;
}

.action-notice {
  margin: 8px 0 0;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.seller {
  margin-top: 12px;
  padding: 10px 0 0;
}

.seller h2 {
  margin: 0 0 12px;
  color: var(--reloop-muted);
  font-size: .83rem;
  font-weight: 500;
}

.seller-details {
  display: flex;
  align-items: center;
  gap: 12px;
}

.seller-details .seller-initial {
  width: 44px;
  height: 44px;
}

.seller-area,
.seller-name {
  margin: 0;
}

.seller-area {
  color: var(--reloop-muted);
  font-size: .8rem;
}

.report-action {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
  color: var(--reloop-muted);
  font-size: .8rem;
}

.report-action p {
  margin: 0;
}

.report-action button {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}

.report-action button:hover {
  color: var(--reloop-green);
}

.seller-name {
  font-weight: 700;
}
</style>
