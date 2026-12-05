<script setup>
import ItemPhoto from '../../item/components/ItemPhoto.vue';

defineProps({
  transaction: { type: Object, required: true },
  item: { type: Object, required: true },
  status: { type: Object, required: true },
});
</script>

<template>
  <article class="transaction-card">
    <div class="transaction-photo"><ItemPhoto :item="item"/></div>
    <div class="transaction-copy">
      <div class="transaction-tags">
        <span class="trade-tag" :class="{ exchange: item.type === 'exchange' }">
          {{ item.type === 'exchange' ? '物々交換' : '無償譲渡' }}
        </span>
        <span class="status-tag" :data-tone="status.tone">{{ status.label }}</span>
      </div>
      <h3>{{ item.name }}</h3>
      <p>
        {{ transaction.direction === 'incoming' ? '申請者' : '出品者' }}：{{ transaction.person }}
        <span aria-hidden="true"> ・ </span>
        <time :datetime="transaction.date">{{ transaction.date.replace(/-/g, '/') }}</time>
      </p>
    </div>
    <RouterLink class="transaction-link" :to="{ name: 'item-detail', params: { id: item.id } }">
      アイテムを見る <span aria-hidden="true">›</span>
    </RouterLink>
  </article>
</template>

<style scoped>
.transaction-card {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  padding: 13px;
  border-radius: 14px;
  background: #fff;
}

.transaction-photo {
  overflow: hidden;
  border-radius: 9px;
}

.transaction-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.trade-tag,
.status-tag {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: .73rem;
}

.trade-tag {
  background: #e3f1e4;
  color: #24563a;
}

.trade-tag.exchange {
  background: #f6ecd5;
  color: #63461d;
}

.status-tag {
  background: #edf0ed;
  color: var(--reloop-muted);
}

.status-tag[data-tone='pending'] {
  background: #fff2d9;
  color: #734d14;
}

.status-tag[data-tone='active'] {
  background: #e6eff7;
  color: #2a5475;
}

h3 {
  margin: 6px 0 4px;
  font-size: 1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

p {
  margin: 0;
  color: var(--reloop-muted);
  font-size: .82rem;
}

.transaction-link {
  justify-self: end;
  padding: 8px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  color: var(--reloop-green);
  font-size: .82rem;
  text-decoration: none;
  white-space: nowrap;
}

.transaction-link:hover {
  background: #edf5eb;
  color: var(--reloop-green);
}

@media (max-width: 600px) {
  .transaction-card {
    grid-template-columns: 68px minmax(0, 1fr);
    gap: 10px;
  }

  .transaction-link {
    grid-column: 1 / -1;
  }
}
</style>
