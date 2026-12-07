<script setup>
/**
 * 取引一覧カード
 */
import TransactionStatusBadge from "./TransactionStatusBadge.vue";
import ItemPhoto from "../../item/components/ItemPhoto.vue";

defineProps({
  transaction: { type: Object, required: true },
  item: { type: Object, required: true },
  returnQuery: { type: Object, default: () => ({}) },
});
</script>

<template>
  <article class="transaction-card position-relative align-items-center">
    <div class="transaction-photo overflow-hidden">
      <ItemPhoto :item="item" />
    </div>
    <div class="transaction-copy">
      <TransactionStatusBadge :status="transaction.status" show-dot />
      <h3>{{ item.name }}</h3>
      <p>
        {{ item.type === "exchange" ? "物々交換" : "無償譲渡" }}
        <span aria-hidden="true"> ・ </span>
        {{ transaction.person }}さん{{
          transaction.direction === "incoming" ? "からの申請" : "への申請"
        }}
        <span aria-hidden="true"> ・ </span>
        <time :datetime="transaction.date">{{ transaction.dateLabel }}</time>
      </p>
    </div>
    <RouterLink
      class="transaction-link d-inline-flex align-items-center gap-1 text-decoration-none text-nowrap"
      :to="{
        name: 'transaction-detail',
        params: { id: transaction.id },
        query: returnQuery,
      }"
      :aria-label="item.name + 'の取引詳細'"
    >
      取引の詳細
      <svg
        viewBox="0 0 20 20"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m8 5 5 5-5 5" />
      </svg>
    </RouterLink>
  </article>
</template>

<style scoped>
.transaction-card {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) auto;
  gap: 16px;
  padding: 13px;
  border-radius: 14px;
  background: #fff;
}

.transaction-photo {
  border-radius: 9px;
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
  font-size: 0.82rem;
}

.transaction-link {
  justify-self: end;
  color: var(--reloop-green);
  font-size: 0.82rem;
}

.transaction-link::after {
  position: absolute;
  inset: 0;
  border-radius: 14px;
  content: "";
}

.transaction-link:focus-visible {
  outline: 0;
}

.transaction-link:focus-visible::after {
  outline: 2px solid var(--reloop-green);
  outline-offset: 2px;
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
