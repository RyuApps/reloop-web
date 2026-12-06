<script setup>
defineProps({ status: { type: String, required: true } });
defineEmits(['retry']);
</script>

<template>
  <div v-if="status === 'loading' || status === 'error'" class="category-status">
    <span role="status">{{ status === 'loading' ? 'カテゴリーを読み込み中…' : 'カテゴリーを読み込めませんでした。' }}</span>
    <button v-if="status === 'error'" type="button" @click="$emit('retry')">再読み込み</button>
  </div>
</template>

<style scoped>
.category-status {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  color: var(--reloop-muted);
  font-size: .86rem;
}

button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  text-decoration: underline;
}
</style>
