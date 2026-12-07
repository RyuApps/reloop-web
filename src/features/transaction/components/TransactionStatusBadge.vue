<script setup>
/**
 * 取引状態のバッジ
 */
import { computed } from "vue";

import { transactionStatuses } from "../transactionWorkflow";

const props = defineProps({
  status: { type: String, required: true },
  showDot: { type: Boolean, default: false },
});
const presentation = computed(() => transactionStatuses[props.status]);
</script>

<template>
  <span
    v-if="presentation"
    class="status-tag d-inline-flex align-items-center"
    :class="{ 'with-dot': showDot }"
    :data-tone="presentation.tone"
  >
    {{ presentation.label }}
  </span>
</template>

<style scoped>
.status-tag {
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  background: #edf0ed;
  color: var(--reloop-muted);
  font-size: 0.73rem;
  font-weight: 650;
}

.status-tag.with-dot::before {
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: currentColor;
  content: "";
}

.status-tag[data-tone="pending"] {
  background: #eee7f8;
  color: #594078;
}

.status-tag[data-tone="active"] {
  background: #e6eff7;
  color: #2a5475;
}
</style>
