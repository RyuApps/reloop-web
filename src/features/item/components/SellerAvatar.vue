<script setup>
defineProps({
  name: { type: String, required: true },
  src: { type: String, default: '' },
  decorative: { type: Boolean, default: false },
});
</script>

<template>
  <span
    class="seller-avatar"
    :role="decorative ? undefined : 'img'"
    :aria-hidden="decorative ? true : undefined"
    :aria-label="decorative ? undefined : '出品者：' + name"
    :title="decorative ? undefined : name"
  >
    <img v-if="src" :src="src" alt="">
    <template v-else>{{ name.charAt(0) }}</template>
  </span>
</template>

<style scoped>
.seller-avatar {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: #e3f1e4;
  color: #24563a;
  font-size: 1rem;
  font-weight: 650;
}
.seller-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
