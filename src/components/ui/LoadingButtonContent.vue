<script setup>
import LoadingSpinner from './LoadingSpinner.vue';

defineProps({ loading: Boolean });
</script>

<template>
  <span class="button-content">
    <span class="button-label" :class="{ 'button-label-hidden': loading }"><slot/></span>
    <LoadingSpinner v-if="loading" class="button-spinner"/>
  </span>
</template>

<style scoped>
.button-content {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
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
  position: absolute;
  inset: 0;
  margin: auto;
}
</style>
