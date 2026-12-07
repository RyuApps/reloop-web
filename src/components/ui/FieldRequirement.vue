<script setup>
defineProps({
  optional: { type: Boolean, default: false },
});
</script>

<template>
  <span class="field-requirement" :class="{ optional }">{{ optional ? '任意' : '必須' }}</span>
</template>

<style scoped>
.field-requirement {
  display: inline-block;
  padding: 1px 5px;
  border: 1px solid currentColor;
  border-radius: 4px;
  color: var(--reloop-required);
  font-size: .68rem;
  font-weight: 400;
  line-height: 1.35;
  transform: translateY(-1px);
  white-space: nowrap;
}

.optional {
  color: var(--reloop-placeholder);
}
</style>
