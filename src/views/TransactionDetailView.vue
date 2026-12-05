<script setup>
import { computed, nextTick, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import ItemPhoto from '../features/item/components/ItemPhoto.vue';
import { listingSamples } from '../features/item/listingSamples';
import SellerAvatar from '../features/item/components/SellerAvatar.vue';
import TransactionHandover from '../features/transaction/components/TransactionHandover.vue';
import TransactionProgress from '../features/transaction/components/TransactionProgress.vue';
import TransactionStatusBadge from '../features/transaction/components/TransactionStatusBadge.vue';
import { allowedTransactionStatuses, transactionSection } from '../features/transaction/transactionWorkflow';

const actionLabels = {
  approved: '申請を承認する',
  declined: '申請を拒否する',
  withdrawn: '申請を取り消す',
  completed: '受け渡し完了を確認する',
  cancelled: '取引をキャンセルする',
};
const route = useRoute();
const store = useStore();
const transaction = computed(() => store.state.transactions.entries.find(({ id }) => id === route.params.id));
const item = computed(() => transaction.value && listingSamples.find(({ id }) => id === transaction.value.itemId));
const actions = computed(() => transaction.value ? allowedTransactionStatuses(transaction.value) : []);
const backQuery = computed(() => transaction.value ? { view: transactionSection(transaction.value) } : {});
const nextStep = computed(() => {
  const entry = transaction.value;
  if (!entry) return '';
  if (entry.status === 'pending') {
    return entry.direction === 'incoming' ? '内容を確認し、申請を承認または拒否してください。' : '出品者の承認をお待ちください。';
  }
  if (entry.status === 'approved') {
    return entry.handover ? 'アイテムを受け渡したら、完了を確認してください。' : '受け渡しの日時と場所を入力してください。';
  }
  return '';
});
const notice = ref('');
const pendingStatus = ref('');
const confirmation = ref(null);
const actionsHeading = ref(null);

function askToChangeStatus(nextStatus) {
  pendingStatus.value = nextStatus;
  confirmation.value.showModal();
}

async function confirmStatus() {
  const nextStatus = pendingStatus.value;
  confirmation.value.close();

  store.commit('transactions/changeStatus', { id: transaction.value.id, status: nextStatus });
  if (transaction.value.status === nextStatus) {
    notice.value = '取引状況を更新しました。';
    await nextTick();
    if (actionsHeading.value) actionsHeading.value.focus();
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
        <p v-if="transaction">{{ transaction.direction === 'incoming' ? '届いた申請' : '送った申請' }} ・ <time :datetime="transaction.date">{{ transaction.date.replace(/-/g, '/') }}</time></p>
      </div>
      <TransactionStatusBadge v-if="transaction && item" :status="transaction.status" show-dot/>
    </header>

    <template v-if="transaction && item">
      <div class="detail-panels">
        <div class="detail-column">
          <section class="detail-card" aria-labelledby="transaction-item">
            <h2 id="transaction-item">取引アイテム</h2>
            <RouterLink class="item-link" :to="{ name: 'item-detail', params: { id: item.id } }">
              <div class="item-cover"><ItemPhoto :item="item"/></div>
              <div>
                <span class="trade-type">{{ item.type === 'exchange' ? '物々交換' : '無償譲渡' }}</span>
                <strong>{{ item.name }}</strong>
                <p>{{ item.category }} ・ {{ item.area }}</p>
              </div>
              <span class="item-arrow" aria-hidden="true">›</span>
            </RouterLink>

            <dl v-if="transaction.exchangeItem" class="transaction-facts exchange-item">
              <div><dt>交換アイテム</dt><dd>{{ transaction.exchangeItem }}</dd></div>
            </dl>
          </section>

          <TransactionHandover class="detail-card" :transaction="transaction"/>
        </div>

        <div class="detail-column">
          <TransactionProgress :transaction="transaction"/>

          <section class="detail-card" aria-labelledby="partner-title">
            <h2 id="partner-title">取引相手</h2>
            <div class="transaction-partner">
              <SellerAvatar :name="transaction.person" decorative/>
              <div>
                <strong>{{ transaction.person }}さん</strong>
                <p>{{ transaction.direction === 'incoming' ? '申請者' : '出品者' }}</p>
              </div>
            </div>
          </section>

          <section v-if="actions.length || notice" class="detail-card" aria-labelledby="transaction-actions">
            <h2 id="transaction-actions" ref="actionsHeading" tabindex="-1">取引の操作</h2>
            <p v-if="nextStep" class="next-step">{{ nextStep }}</p>
            <div v-if="actions.length" class="action-row">
              <button
                v-for="action in actions"
                :key="action"
                type="button"
                :class="action === 'approved' || action === 'completed' ? 'primary-button' : 'secondary-button'"
                @click="askToChangeStatus(action)"
              >{{ actionLabels[action] }}</button>
            </div>
            <p v-if="notice" class="notice" role="status">{{ notice }}</p>
          </section>
        </div>
      </div>

      <dialog ref="confirmation" class="confirmation" aria-labelledby="confirmation-title" @close="pendingStatus = ''">
        <h2 id="confirmation-title">取引状況を更新しますか？</h2>
        <p>{{ actionLabels[pendingStatus] }}</p>
        <div class="action-row">
          <button class="secondary-button" type="button" autofocus @click="confirmation.close()">戻る</button>
          <button class="primary-button" type="button" @click="confirmStatus">確定する</button>
        </div>
      </dialog>
    </template>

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

.confirmation::backdrop { background: #1b332573; }

@media (max-width: 900px) {
  .detail-panels { grid-template-columns: minmax(0, 1fr); }
}

</style>
