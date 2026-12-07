<script setup>
/**
 * お気に入りアイコン
 */
defineProps({
  selected: { type: Boolean, default: false },
  size: { type: Number, default: 20 },
});
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    :fill="selected ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="1.7"
    aria-hidden="true"
  >
    <path
      d="M12 20S4 15 4 9.5a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8C20 15 12 20 12 20Z"
    />
  </svg>
</template>

<style scoped>
svg {
  color: #f8840d;
}
</style>
