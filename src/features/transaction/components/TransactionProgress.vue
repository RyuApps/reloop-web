<script setup>
/**
 * 取引の進行状況
 */
import { computed } from "vue";

const props = defineProps({
  transaction: { type: Object, required: true },
  shipments: { type: Array, default: () => [] },
});

const steps = computed(() => {
  const { status, direction, handover, handoverMethod } = props.transaction;
  const application = {
    label:
      direction === "incoming" ? "申請を受け付けました" : "申請を送りました",
    state: "done",
  };
  if (status === "declined" || status === "withdrawn") {
    return [
      application,
      {
        label:
          status === "declined" ? "申請を拒否しました" : "申請を取り消しました",
        state: "closed",
      },
    ];
  }

  const approval = {
    label: "申請の承認",
    state: status === "pending" ? "current" : "done",
  };
  if (status === "cancelled") {
    return [
      application,
      approval,
      { label: "取引をキャンセルしました", state: "closed" },
    ];
  }

  if (handoverMethod === "shipping") {
    const expectedCount = props.transaction.item.type === "exchange" ? 2 : 1;
    const dispatched =
      props.shipments.filter((shipment) => shipment.shippedAt).length >=
      expectedCount;
    return [
      application,
      approval,
      {
        label: "配送の準備",
        state:
          status === "completed" || dispatched
            ? "done"
            : status === "approved"
            ? "current"
            : "upcoming",
      },
      {
        label: "受取確認",
        state:
          status === "completed" ? "done" : dispatched ? "current" : "upcoming",
      },
    ];
  }

  return [
    application,
    approval,
    {
      label: "日時・場所の調整",
      state:
        status === "completed" || handover
          ? "done"
          : status === "approved"
          ? "current"
          : "upcoming",
    },
    {
      label: "受け渡し完了",
      state:
        status === "completed" ? "done" : handover ? "current" : "upcoming",
    },
  ];
});

const stepStates = {
  done: "完了",
  current: "進行中",
  upcoming: "未完了",
  closed: "終了",
};
</script>

<template>
  <section class="progress-card" aria-labelledby="transaction-progress">
    <h2 id="transaction-progress">取引の進み具合</h2>
    <ol>
      <li
        v-for="step in steps"
        :key="step.label"
        :data-state="step.state"
        :aria-current="step.state === 'current' ? 'step' : undefined"
      >
        <span class="step-marker d-grid rounded-circle" aria-hidden="true">{{
          step.state === "done" ? "✓" : ""
        }}</span>
        <span>{{ step.label }}</span>
        <span class="visually-hidden">（{{ stepStates[step.state] }}）</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.progress-card {
  padding: clamp(16px, 2.4vw, 24px);
  border-radius: 14px;
  background: #fff;
}

h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

ol {
  display: grid;
  gap: 13px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
}

li {
  position: relative;
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  min-height: 24px;
  font-size: 0.85rem;
}

li:not(:last-child)::after {
  position: absolute;
  top: 25px;
  bottom: -12px;
  left: 11px;
  width: 1px;
  background: #dfe8dc;
  content: "";
}

.step-marker {
  width: 24px;
  height: 24px;
  place-items: center;
  border: 1px solid #dde5da;
  background: #fff;
  color: var(--reloop-green);
  font-size: 0.8rem;
  font-weight: 700;
}

li[data-state="done"] .step-marker {
  border-color: #e4efe3;
  background: #e4efe3;
}

li[data-state="current"] {
  color: var(--reloop-green);
  font-weight: 700;
}

li[data-state="current"] .step-marker {
  border: 7px solid var(--reloop-green);
}

li[data-state="upcoming"],
li[data-state="closed"] {
  color: var(--reloop-muted);
}

li[data-state="closed"] .step-marker {
  background: #edf0ed;
}
</style>
