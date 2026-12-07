<script setup>
/**
 * 会員プロフィールのアバター
 */
defineProps({
  name: { type: String, required: true },
  src: { type: String, default: "" },
});
</script>

<template>
  <span
    class="member-avatar d-grid flex-shrink-0 overflow-hidden rounded-circle"
    aria-hidden="true"
  >
    <img class="w-100 h-100" v-if="src" :src="src" alt="" />
    <template v-else>{{ Array.from(name.trim())[0] || "R" }}</template>
  </span>
</template>

<style scoped>
.member-avatar {
  width: var(--member-avatar-size, 38px);
  height: var(--member-avatar-size, 38px);
  place-items: center;
  background: #e0ebd8;
  color: #42633d;
  font-weight: 700;
}

.member-avatar img {
  object-fit: cover;
}
</style>
