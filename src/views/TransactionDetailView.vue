<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import { itemTransactionsApi } from '../api/itemTransactions';
import { useListingCategories } from '../features/item/useListingCategories';
import { itemTransactionView } from '../features/transaction/itemTransactionView';
import ItemPhoto from '../features/item/components/ItemPhoto.vue';
import { listingSamples } from '../features/item/listingSamples';
import SellerAvatar from '../features/item/components/SellerAvatar.vue';
import TransactionHandover from '../features/transaction/components/TransactionHandover.vue';
import TransactionProgress from '../features/transaction/components/TransactionProgress.vue';
import TransactionStatusBadge from '../features/transaction/components/TransactionStatusBadge.vue';
import { allowedTransactionStatuses, transactionSection } from '../features/transaction/transactionWorkflow';

const transactionActions = {
  approved: {
    label: '申請を承認する',
    title: '申請を承認しますか？',
    description: '承認すると取引が成立し、対象のアイテムは取引中になります。',
    confirm: '承認する',
  },
  declined: {
    label: '申請を拒否する',
    title: '申請を拒否しますか？',
    description: 'この申請は不承認となり、終了します。',
    confirm: '拒否する',
  },
  withdrawn: {
    label: '申請を取り消す',
    title: '申し込みを取り消しますか？',
    description: '送信した申し込みを取り消します。',
    confirm: '取り消す',
  },
  completed: {
    label: '受け渡し完了を確認する',
    title: '取引を完了しますか？',
    description: 'アイテムの受け渡しが済んでいることを確認してください。',
    confirm: '取引を完了する',
  },
  cancelled: {
    label: '取引をキャンセルする',
    title: '取引をキャンセルしますか？',
    description: '成立した取引を終了します。',
    confirm: '取引をキャンセルする',
  },
};
const route = useRoute();
const store = useStore();
const { categories } = useListingCategories();
const preview = computed(() => store.state.transactions.entries.find(({ id }) => id === route.params.id));
const serverTransaction = ref(null);
const status = ref('loading');
let version = 0;
const transaction = computed(() => preview.value || serverTransaction.value);
const item = computed(() => {
  if (preview.value) return listingSamples.find(({ id }) => id === preview.value.itemId);
  if (!serverTransaction.value) return null;
  const listing = serverTransaction.value.item;
  const category = categories.value.find(({ id }) => id === listing.category);
  return { ...listing, category: category ? category.label : '' };
});
const actions = computed(() => {
  if (preview.value) return allowedTransactionStatuses(preview.value);
  const entry = serverTransaction.value;
  if (!entry) return [];
  if (entry.status === 'pending') return allowedTransactionStatuses(entry);
  return entry.status === 'approved' && entry.handoverMethod === 'in-person' && entry.handover
    && entry.direction === 'outgoing' ? ['completed'] : [];
});
const backQuery = computed(() => {
  if (route.query.view || route.query.page) return { view: route.query.view, page: route.query.page };
  return transaction.value ? { view: transactionSection(transaction.value) } : {};
});
const dateLabel = computed(() => preview.value ? preview.value.date.replace(/-/g, '/') : transaction.value.dateLabel);

async function loadTransaction() {
  const current = ++version;
  const id = route.params.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => current === version && id === route.params.id && uid === store.state.auth.firebaseUid;
  serverTransaction.value = null;
  status.value = 'loading';
  if (preview.value || !uid) return;
  try {
    const result = await itemTransactionsApi.getDetail(id, uid);
    if (!isCurrent()) return;
    if (!result || result.uid !== id) throw new Error('取引詳細の応答形式が不正です。');
    serverTransaction.value = itemTransactionView(result);
    status.value = 'ready';
  } catch (error) {
    if (isCurrent()) status.value = error.status === 404 ? 'missing' : 'error';
  }
}

watch([() => route.params.id, () => store.state.auth.firebaseUid], loadTransaction, { immediate: true });
onBeforeUnmount(() => { version++; });
const nextStep = computed(() => {
  const entry = transaction.value;
  if (!entry) return '';
  if (entry.status === 'pending') {
    return entry.direction === 'incoming' ? '内容を確認し、申請を承認または拒否してください。' : '出品者の承認をお待ちください。';
  }
  if (entry.status === 'approved' && !preview.value && entry.handoverMethod === 'in-person' && entry.handover
    && entry.direction === 'incoming') {
    return '受け渡し後に、申請者が取引の完了を確認します。';
  }
  if (entry.status === 'approved' && preview.value) {
    return entry.handover ? 'アイテムを受け渡したら、完了を確認してください。' : '受け渡しの日時と場所を入力してください。';
  }
  return '';
});
const notice = ref('');
const actionError = ref('');
const updating = ref(false);
const savingMeeting = ref(false);
const meetingNotice = ref('');
const meetingError = ref('');
const pendingStatus = ref('');
const pendingAction = computed(() => transactionActions[pendingStatus.value]);
const confirmation = ref(null);
const actionsHeading = ref(null);

function askToChangeStatus(nextStatus) {
  actionError.value = '';
  pendingStatus.value = nextStatus;
  confirmation.value.showModal();
}

async function confirmStatus() {
  if (updating.value || !actions.value.includes(pendingStatus.value)) return;

  const nextStatus = pendingStatus.value;
  const id = transaction.value.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => id === route.params.id && uid === store.state.auth.firebaseUid;
  notice.value = '';
  actionError.value = '';
  updating.value = true;

  try {
    if (preview.value) {
      store.commit('transactions/changeStatus', { id, status: nextStatus });
    } else {
      const result = nextStatus === 'completed'
        ? await itemTransactionsApi.completeHandover(id, uid)
        : await itemTransactionsApi.updateStatus(id, nextStatus, uid);
      if (!isCurrent()) return;
      if (!result || result.uid !== id || result.status !== nextStatus) {
        throw new Error('取引更新の応答形式が不正です。');
      }
      serverTransaction.value = itemTransactionView(result);
    }
    notice.value = '取引状況を更新しました。';
    confirmation.value.close();
    await nextTick();
    if (actionsHeading.value) actionsHeading.value.focus();
  } catch (error) {
    if (!isCurrent()) return;
    actionError.value = error.status && error.status < 500
      ? error.message : '取引状況を更新できませんでした。もう一度お試しください。';
    if (error.type === 'ITEM_TRANSACTION_STATUS_CONFLICT') {
      confirmation.value.close();
      await loadTransaction();
    }
  } finally {
    updating.value = false;
  }
}

async function saveMeeting({ dateTime, place }) {
  if (savingMeeting.value || updating.value) return;
  const id = transaction.value.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => id === route.params.id && uid === store.state.auth.firebaseUid;
  meetingNotice.value = '';
  meetingError.value = '';
  savingMeeting.value = true;

  try {
    if (preview.value) {
      store.commit('transactions/saveHandover', { id, dateTime, place });
    } else {
      const result = await itemTransactionsApi.saveMeeting(id, {
        meetingAt: `${dateTime}+09:00`,
        meetingPlace: place,
      }, uid);
      if (!isCurrent()) return;
      if (!result || result.uid !== id || !result.meetingAt) throw new Error('予定の応答形式が不正です。');
      serverTransaction.value = itemTransactionView(result);
    }
    meetingNotice.value = '受け渡しの予定を保存しました。';
  } catch (error) {
    if (isCurrent()) {
      meetingError.value = error.type === 'VALIDATION_FAILED' ? 'これからの日時と待ち合わせ場所を入力してください。'
        : error.status && error.status < 500 ? error.message : '受け渡しの予定を保存できませんでした。';
    }
  } finally {
    savingMeeting.value = false;
  }
}
</script>

<template>
  <div class="transaction-detail">
    <RouterLink class="back-link" :to="{ name: 'transaction-list', query: backQuery }">
      <span aria-hidden="true">←</span> 取引管理
    </RouterLink>
    <header class="detail-header">
      <div>
        <h1>取引詳細</h1>
        <p v-if="transaction">{{ transaction.direction === 'incoming' ? '届いた申請' : '送った申請' }} ・ <time :datetime="transaction.date">{{ dateLabel }}</time></p>
      </div>
      <TransactionStatusBadge v-if="transaction && item" :status="transaction.status" show-dot/>
    </header>

    <template v-if="transaction && item">
      <div class="detail-panels">
        <div class="detail-column">
          <section class="detail-card" aria-labelledby="transaction-item">
            <h2 id="transaction-item">取引アイテム</h2>
            <component
              :is="preview || item.published ? 'RouterLink' : 'div'"
              class="item-link"
              :to="preview || item.published ? { name: 'item-detail', params: { id: item.id } } : undefined"
            >
              <div class="item-cover"><ItemPhoto :item="item"/></div>
              <div>
                <span class="trade-type">{{ item.type === 'exchange' ? '物々交換' : '無償譲渡' }}</span>
                <strong>{{ item.name }}</strong>
                <p v-if="item.category || item.area">{{ [item.category, item.area].filter(Boolean).join(' ・ ') }}</p>
              </div>
              <span v-if="preview || item.published" class="item-arrow" aria-hidden="true">›</span>
            </component>

            <dl v-if="transaction.exchangeItem" class="transaction-facts exchange-item">
              <div><dt>交換アイテム</dt><dd>{{ transaction.exchangeItem }}</dd></div>
            </dl>
          </section>

          <TransactionHandover
            v-if="preview || transaction.handoverMethod === 'in-person'"
            class="detail-card"
            :transaction="transaction"
            :saving="savingMeeting || updating"
            :notice="meetingNotice"
            :error="meetingError"
            @save="saveMeeting"
          />
          <section v-else class="detail-card" aria-labelledby="transaction-handover">
            <h2 id="transaction-handover">受け渡し方法</h2>
            <dl class="transaction-facts">
              <div><dt>方法</dt><dd>{{ transaction.handoverMethod === 'shipping' ? '配送' : '直接手渡し' }}</dd></div>
              <div v-if="transaction.shippingFeeLabel"><dt>送料の負担</dt><dd>{{ transaction.shippingFeeLabel }}</dd></div>
            </dl>
          </section>
          <section v-if="transaction.applicationMessage" class="detail-card" aria-labelledby="application-message">
            <h2 id="application-message">申し込みメッセージ</h2>
            <p class="application-message">{{ transaction.applicationMessage }}</p>
          </section>
        </div>

        <div class="detail-column">
          <TransactionProgress :transaction="transaction"/>

          <section class="detail-card" aria-labelledby="partner-title">
            <h2 id="partner-title">取引相手</h2>
            <div class="transaction-partner">
              <SellerAvatar :name="transaction.person" :src="transaction.avatarUrl || ''" decorative/>
              <div>
                <strong>{{ transaction.person }}さん</strong>
                <p>{{ transaction.direction === 'incoming' ? '申請者' : '出品者' }}</p>
              </div>
            </div>
          </section>

          <section v-if="actions.length || notice || actionError || nextStep" class="detail-card" aria-labelledby="transaction-actions">
            <h2 id="transaction-actions" ref="actionsHeading" tabindex="-1">取引の操作</h2>
            <p v-if="nextStep" class="next-step">{{ nextStep }}</p>
            <div v-if="actions.length" class="action-row">
              <button
                v-for="action in actions"
                :key="action"
                type="button"
                :class="action === 'approved' || action === 'completed' ? 'primary-button' : 'secondary-button'"
                :disabled="savingMeeting || updating"
                @click="askToChangeStatus(action)"
              >{{ transactionActions[action].label }}</button>
            </div>
            <p v-if="notice" class="notice" role="status">{{ notice }}</p>
            <p v-if="actionError" class="notice action-error" role="alert">{{ actionError }}</p>
          </section>
        </div>
      </div>

      <dialog ref="confirmation" class="confirmation" aria-labelledby="confirmation-title"
              aria-describedby="confirmation-description" @cancel.prevent="!updating && confirmation.close()" @close="pendingStatus = ''">
        <h2 id="confirmation-title">{{ pendingAction && pendingAction.title }}</h2>
        <p id="confirmation-description">{{ pendingAction && pendingAction.description }}</p>
        <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>
        <div class="action-row">
          <button class="secondary-button" type="button" autofocus :disabled="updating" @click="confirmation.close()">戻る</button>
          <button class="primary-button" type="button" :disabled="updating" @click="confirmStatus">
            {{ updating ? '更新中…' : pendingAction && pendingAction.confirm }}
          </button>
        </div>
      </dialog>
    </template>

    <template v-else-if="status === 'loading'">
      <span class="visually-hidden" role="status">取引詳細を読み込み中…</span>
      <div class="detail-panels" aria-hidden="true">
        <div v-for="panel in 2" :key="panel" class="detail-card detail-skeleton"><span/><span/><span/></div>
      </div>
    </template>
    <section v-else-if="status === 'error'" class="detail-card">
      <h2 role="alert">取引を読み込めませんでした</h2>
      <button class="secondary-button" type="button" @click="loadTransaction">再読み込み</button>
    </section>
    <section v-else class="detail-card">
      <h2>取引が見つかりません</h2>
      <p class="notice">取引一覧から項目を選び直してください。</p>
    </section>
  </div>
</template>

<style scoped>
.transaction-detail {
  max-width: 1100px;
  margin-inline: auto;
}

.back-link {
  display: inline-flex;
  gap: 7px;
  margin-bottom: 10px;
  color: var(--reloop-green);
  font-size: .87rem;
  text-decoration: none;
}

h1 {
  margin: 0;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

.detail-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  padding: clamp(15px, 2.5vw, 24px);
  border-radius: 14px;
  background: #e8f1e5;
}

.detail-header p,
.next-step,
.transaction-partner p {
  margin: 6px 0 0;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.detail-panels,
.detail-column {
  display: grid;
  gap: 14px;
}

.detail-panels {
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  align-items: start;
}

.detail-card {
  min-width: 0;
  padding: clamp(15px, 2.5vw, 24px);
  border-radius: 14px;
  background: #fff;
}

.action-error {
  color: #983e39;
}

.confirmation .action-row {
  justify-content: flex-end;
}

.confirmation button:disabled {
  opacity: .55;
}

.application-message {
  margin-bottom: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.detail-skeleton {
  display: grid;
  gap: 14px;
}

.detail-skeleton span {
  width: 65%;
  height: 14px;
  border-radius: 6px;
  background: #e8efe7;
}

.detail-skeleton span:first-child {
  width: 38%;
  height: 22px;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
}

.transaction-partner {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 13px;
}

.transaction-partner p {
  margin-top: 1px;
}

.item-link {
  display: grid;
  grid-template-columns: clamp(76px, 10vw, 122px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 9px;
  border-radius: 9px;
  background: #f5f8f3;
  color: var(--reloop-ink);
  text-decoration: none;
}

.item-link strong {
  display: block;
  font-size: clamp(1rem, 1.4vw, 1.2rem);
  overflow-wrap: anywhere;
}

.trade-type {
  display: block;
  margin-bottom: 2px;
  color: var(--reloop-green);
  font-size: .75rem;
  font-weight: 650;
}

.item-link:hover {
  background: #edf5eb;
  color: var(--reloop-ink);
}

.item-cover {
  overflow: hidden;
  border-radius: 7px;
}

.item-link p,
.notice {
  margin: 4px 0 0;
  color: var(--reloop-muted);
  font-size: .84rem;
}

.item-arrow {
  padding-inline-end: 5px;
  color: var(--reloop-green);
}

.transaction-facts {
  display: grid;
  gap: 6px;
  margin: 12px 0 0;
}

.transaction-facts div {
  display: grid;
  grid-template-columns: minmax(6.5em, 1fr) minmax(0, 2fr);
  gap: 10px;
  font-size: .88rem;
}

.exchange-item {
  padding-top: 11px;
  border-top: 1px solid #e7ede6;
}

dt { color: var(--reloop-muted); }
dd { margin: 0; overflow-wrap: anywhere; }

.action-row { margin-top: 12px; }

.primary-button,
.secondary-button {
  min-height: 41px;
  padding: 7px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-ink);
  font-size: .85rem;
}

.primary-button {
  border-color: var(--reloop-green);
  background: var(--reloop-green);
  color: #fff;
}

.primary-button:hover { background: var(--reloop-green-hover); }
.secondary-button:hover { background: #f3f6f1; }
.notice { margin-top: 10px; }

.confirmation {
  width: min(calc(100% - 32px), 420px);
  padding: 22px;
  border: 0;
  border-radius: 14px;
}

.confirmation p {
  margin: 8px 0 0;
  color: var(--reloop-muted);
}

.confirmation .action-error {
  color: #983e39;
}

.confirmation::backdrop { background: #1b332573; }

@media (max-width: 900px) {
  .detail-panels { grid-template-columns: minmax(0, 1fr); }
}

</style>
