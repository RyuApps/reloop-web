<script setup>
/**
 * アイテムの概要と操作
 */
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useStore } from "vuex";

import ContactMemberDialog from "../../message/components/ContactMemberDialog.vue";
import { useContactDialog } from "../../message/useContactDialog";
import ItemApplicationDialog from "./ItemApplicationDialog.vue";
import ItemFactIcon from "./ItemFactIcon.vue";
import ItemReportDialog from "./ItemReportDialog.vue";
import ItemFavoriteIcon from "./ItemFavoriteIcon.vue";

import { usePageLoadError } from "../../../router/usePageLoadError";

const { retryFilters } = usePageLoadError();
const props = defineProps({ item: { type: Object, required: true } });
const store = useStore();
const router = useRouter();
const now = ref(Date.now());
let timeRefresh;
onMounted(() => {
  timeRefresh = window.setInterval(() => {
    now.value = Date.now();
  }, 30000);
});
onUnmounted(() => window.clearInterval(timeRefresh));

const publishedAt = computed(() => {
  if (!props.item.publishedAt) return null;
  const date = new Date(props.item.publishedAt);
  if (!Number.isFinite(date.getTime())) return null;

  const minutes = Math.floor((now.value - date.getTime()) / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  let relative = "たった今";
  if (days > 0) relative = `${days}日前`;
  else if (hours > 0) relative = `${hours}時間前`;
  else if (minutes > 0) relative = `${minutes}分前`;

  return relative;
});
const isExchange = computed(() => props.item.type === "exchange");
const canReport = computed(() => {
  const account = store.state.auth.account;
  const item = props.item;
  if (!item.publishedItem || !account || item.ownListing !== false)
    return false;
  return (
    !item.sellerUid || (Boolean(account.uid) && account.uid !== item.sellerUid)
  );
});
const favorites = computed(() => store.state.favorites);
const favorite = computed(() =>
  favorites.value.items.some(({ uid }) => uid === props.item.id),
);

const numberFormat = new Intl.NumberFormat("ja-JP");
const favoriteCountAdjustment = ref(0);
const viewCountLabel = computed(() =>
  Number.isSafeInteger(props.item.viewCount)
    ? numberFormat.format(props.item.viewCount)
    : "",
);
const favoriteCountLabel = computed(() =>
  Number.isSafeInteger(props.item.favoriteCount)
    ? numberFormat.format(
        Math.max(0, props.item.favoriteCount + favoriteCountAdjustment.value),
      )
    : "",
);

async function toggleFavorite() {
  if (!props.item.publishedItem) return;
  const wasFavorite = favorite.value;
  await store.dispatch("favorites/toggle", props.item.publishedItem);
  if (favorite.value !== wasFavorite)
    favoriteCountAdjustment.value += favorite.value ? 1 : -1;
}
const applicationOpen = ref(
  Boolean(
    retryFilters &&
      retryFilters.dialog === "application" &&
      props.item.publishedItem &&
      props.item.ownListing === false,
  ),
);
const canContact = computed(
  () =>
    props.item.canContactSeller !== false &&
    props.item.ownListing === false &&
    Boolean(props.item.sellerUid),
);
const { contactOpen, contactDraft, contactButton, openContact, closeContact } =
  useContactDialog(retryFilters);

const reportOpen = ref(
  Boolean(retryFilters && retryFilters.dialog === "report"),
);
const reported = ref(false);

function onReported() {
  reportOpen.value = false;
  reported.value = true;
}
const applied = ref(false);

function onApplicationSubmitted() {
  applicationOpen.value = false;
  applied.value = true;
}
const shareError = ref("");

async function shareItem() {
  shareError.value = "";
  try {
    const { href } = router.resolve({
      name: "item-detail",
      params: { id: props.item.id },
    });
    await navigator.clipboard.writeText(
      new URL(href, window.location.origin).href,
    );
  } catch {
    shareError.value = "リンクをコピーできませんでした。";
  }
}
</script>

<template>
  <div class="detail-copy">
    <div class="item-status flex-wrap align-items-center">
      <span class="trade-tag" :class="{ exchange: isExchange }">{{
        isExchange ? "物々交換" : "無償譲渡"
      }}</span>
    </div>
    <h1 id="item-title">{{ item.name }}</h1>
    <div
      v-if="publishedAt || viewCountLabel || favoriteCountLabel"
      class="listing-meta flex-wrap align-items-center"
    >
      <span
        v-if="publishedAt"
        class="listing-meta-item d-inline-flex align-items-center text-nowrap"
      >
        <ItemFactIcon name="clock" />
        <span>
          <time :datetime="item.publishedAt">{{ publishedAt }}</time
          >に出品</span
        >
      </span>
      <span
        v-if="viewCountLabel"
        class="listing-meta-item d-inline-flex align-items-center text-nowrap"
      >
        <ItemFactIcon name="views" />
        <span>
          <span class="visually-hidden">閲覧数 </span>{{ viewCountLabel }}
        </span>
      </span>
      <span
        v-if="favoriteCountLabel"
        class="listing-meta-item d-inline-flex align-items-center text-nowrap"
      >
        <ItemFavoriteIcon :size="16" />
        <span>
          <span class="visually-hidden">お気に入り数 </span
          >{{ favoriteCountLabel }}
        </span>
      </span>
    </div>

    <dl class="item-facts d-grid">
      <div>
        <dt>
          <ItemFactIcon name="condition" />
          <span>アイテムの状態</span>
        </dt>
        <dd>{{ item.condition }}</dd>
      </div>
      <div>
        <dt>
          <ItemFactIcon name="area" />
          <span>受け渡しエリア</span>
        </dt>
        <dd>{{ item.area }}</dd>
      </div>
      <div>
        <dt>
          <ItemFactIcon :name="item.isShipping ? 'shipping' : 'handover'" />
          <span>受け渡し方法</span>
        </dt>
        <dd>{{ item.handoverLabel || "直接引き取り" }}</dd>
      </div>
      <div v-if="item.shippingFeeLabel">
        <dt>
          <ItemFactIcon name="fee" />
          <span>送料の負担</span>
        </dt>
        <dd>{{ item.shippingFeeLabel }}</dd>
      </div>
      <div>
        <dt>
          <ItemFactIcon name="category" />
          <span>カテゴリー</span>
        </dt>
        <dd>{{ item.category }}</dd>
      </div>
    </dl>

    <button
      v-if="item.publishedItem && !item.ownListing"
      type="button"
      class="request-button w-100"
      :disabled="applied"
      @click="applicationOpen = true"
    >
      <ItemFactIcon :name="isExchange ? 'handover' : 'gift'" :size="18" />
      <span>{{
        applied
          ? "申し込み済み"
          : isExchange
          ? "交換を申し込む"
          : "譲渡を申し込む"
      }}</span>
    </button>
    <ItemApplicationDialog
      v-if="applicationOpen"
      :item="item"
      @cancel="applicationOpen = false"
      @submitted="onApplicationSubmitted"
    />

    <button
      v-if="canContact"
      ref="contactButton"
      type="button"
      class="contact-seller w-100 text-center text-decoration-none"
      aria-haspopup="dialog"
      @click="openContact"
    >
      <ItemFactIcon name="message" :size="18" />
      <span>出品者に問い合わせる</span>
    </button>
    <ContactMemberDialog
      v-if="canContact && contactOpen"
      v-model:draft="contactDraft"
      :partner-uid="item.sellerUid"
      :partner-name="item.seller"
      :partner-avatar-url="item.sellerAvatarUrl || ''"
      @close="closeContact"
    />

    <div v-if="item.publishedItem" class="secondary-actions">
      <button
        type="button"
        :aria-pressed="favorite"
        :disabled="
          item.publishedItem &&
          (favorites.status !== 'ready' || favorites.pending)
        "
        @click="toggleFavorite"
      >
        <ItemFavoriteIcon :selected="favorite" :size="18" />
        お気に入り
      </button>
      <button type="button" @click="shareItem">
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 16 17 7M10 7h7v7" />
        </svg>
        シェア
      </button>
    </div>
    <p v-if="shareError" class="share-error" role="alert">{{ shareError }}</p>

    <div
      v-if="canReport && !reported"
      class="report-action justify-content-end"
    >
      <button type="button" @click="reportOpen = true">
        このアイテムを通報する
      </button>
    </div>
    <ItemReportDialog
      v-if="canReport && reportOpen"
      :item="item"
      @close="reportOpen = false"
      @reported="onReported"
    />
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
  gap: 10px;
  margin-bottom: 8px;
}

.trade-tag {
  padding: 5px 10px;
  border-radius: 7px;
  background: #e3f1e4;
  color: #24563a;
  font-size: 0.8rem;
  font-weight: 650;
}

.trade-tag.exchange {
  background: #f6ecd5;
  color: #63461d;
}

h1 {
  margin: 0 0 12px;
  font-size: clamp(1.3rem, 1.85vw, 1.75rem);
  font-weight: 650;
  overflow-wrap: anywhere;
}

.listing-meta {
  display: flex;
  gap: 5px 12px;
  margin: -6px 0 12px;
  color: var(--reloop-placeholder);
  font-size: 0.83rem;
}

.listing-meta-item {
  gap: 5px;
}

.item-facts {
  border-top: 1px solid #e7ede6;
}

.item-facts {
  gap: 7px;
  margin: 0 0 13px;
  padding: 11px 0 0;
}

.item-facts div {
  display: grid;
  grid-template-columns: minmax(7.5em, 1fr) minmax(0, 1.6fr);
  gap: 10px;
  font-size: 0.9rem;
}

dt {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: var(--reloop-placeholder);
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
  display: flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  background: var(--reloop-green);
  color: #fff;
  font-weight: 700;
}

.request-button:disabled {
  opacity: 0.65;
}

.request-button:hover:not(:disabled) {
  background: var(--reloop-green-hover);
}

.contact-seller {
  display: flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 10px;
  padding: 8px 14px;
  border: 1px solid #b7d2c0;
  border-radius: 10px;
  background: #fff;
  color: var(--reloop-green);
}

.contact-seller:hover {
  background: #edf5eb;
  color: var(--reloop-green);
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
  font-size: 0.83rem;
}

.secondary-actions button:hover,
.secondary-actions button[aria-pressed="true"] {
  background: #edf5eb;
}

.share-error {
  margin: 8px 0 0;
  color: var(--reloop-placeholder);
  font-size: 0.85rem;
}

.report-action {
  display: flex;
  margin-top: 14px;
  color: var(--reloop-placeholder);
  font-size: 0.8rem;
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
</style>
