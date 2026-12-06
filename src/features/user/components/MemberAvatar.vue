<script setup>
defineProps({
  name: { type: String, required: true },
  src: { type: String, default: '' },
});
</script>

<template>
  <span class="member-avatar" aria-hidden="true">
    <img v-if="src" :src="src" alt="">
    <template v-else>{{ Array.from(name.trim())[0] || 'R' }}</template>
  </span>
</template>

<style scoped>
.member-avatar {
  display: grid;
  width: var(--member-avatar-size, 38px);
  height: var(--member-avatar-size, 38px);
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: #e0ebd8;
  color: #42633d;
  font-weight: 700;
}

.member-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
