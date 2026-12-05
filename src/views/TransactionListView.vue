<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import { listingSamples } from '../features/item/listingSamples';
import TransactionListCard from '../features/transaction/components/TransactionListCard.vue';
import { transactionSection } from '../features/transaction/transactionWorkflow';

const sections = [
  { id: 'all', label: 'すべて' },
  { id: 'incoming', label: '届いた申請' },
  { id: 'outgoing', label: '送った申請' },
  { id: 'history', label: '取引履歴' },
];
const route = useRoute();
const store = useStore();
const activeSection = ref(sections.some(({ id }) => id === route.query.view) ? route.query.view : 'all');
const itemsById = new Map(listingSamples.map((item) => [item.id, item]));
const transactions = computed(() => store.state.transactions.entries
  .filter(({ itemId }) => itemsById.has(itemId))
  .map((transaction) => ({
    ...transaction,
    item: itemsById.get(transaction.itemId),
    section: transactionSection(transaction),
  }))
  .sort((left, right) => right.date.localeCompare(left.date)));

const selectedSection = computed(() => sections.find(({ id }) => id === activeSection.value));
const visibleTransactions = computed(() => {
  if (activeSection.value === 'all') return transactions.value;
  return transactions.value.filter(({ section }) => section === activeSection.value);
});
</script>

<template>
  <div class="transaction-list">
    <h1>取引管理</h1>

    <div class="transaction-sections" role="group" aria-label="取引の表示">
      <button v-for="section in sections" :key="section.id" type="button" :aria-pressed="activeSection === section.id" @click="activeSection = section.id">
        {{ section.label }}
      </button>
    </div>

    <section aria-labelledby="transaction-results">
      <h2 id="transaction-results" class="results-heading">{{ selectedSection.label }} <span role="status">{{ visibleTransactions.length }}件</span></h2>
      <div v-if="visibleTransactions.length" class="transaction-results">
        <TransactionListCard
          v-for="transaction in visibleTransactions"
          :key="transaction.id"
          :transaction="transaction"
          :item="transaction.item"
        />
      </div>
      <p v-else class="empty-transactions">該当する取引はありません。</p>
    </section>
  </div>
</template>

<style scoped>
.transaction-list {
  max-width: 980px;
  margin-inline: auto;
}

h1 {
  margin: 0 0 20px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.transaction-sections {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}

.transaction-sections button {
  min-height: 40px;
  padding: 7px 13px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 999px;
  background: #fff;
  color: var(--reloop-muted);
  font-size: .86rem;
}

.transaction-sections button[aria-pressed='true'] {
  border-color: #c9ddc9;
  background: #e5f0e2;
  color: var(--reloop-green);
  font-weight: 650;
}

.results-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
  font-size: 1.12rem;
  font-weight: 750;
}

.results-heading span {
  color: var(--reloop-muted);
  font-size: .8rem;
  font-weight: 400;
}

.transaction-results {
  display: grid;
  gap: 10px;
}

.empty-transactions {
  margin: 0;
  padding: 40px 16px;
  border-radius: 14px;
  background: #fff;
  color: var(--reloop-muted);
  text-align: center;
}
</style>
