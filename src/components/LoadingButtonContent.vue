<script setup>
/**
 * 処理中のボタン表示
 */
import LoadingSpinner from "./LoadingSpinner.vue";

defineProps({ loading: Boolean });
</script>

<template>
  <span class="button-content align-items-center justify-content-center">
    <span class="button-label" :class="{ 'button-label-hidden': loading }">
      <slot />
    </span>
    <LoadingSpinner v-if="loading" class="button-spinner position-absolute" />
  </span>
</template>

<style scoped>
.button-content {
  position: relative;
  display: inline-flex;
}

.button-label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.button-label-hidden {
  opacity: 0;
}

.button-spinner {
  inset: 0;
  margin: auto;
}
</style>
