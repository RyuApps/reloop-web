<script setup>
defineProps({ status: { type: String, required: true } });
defineEmits(['retry']);
</script>

<template>
  <div v-if="status === 'loading'" class="category-status">
    <span class="visually-hidden" role="status">カテゴリーを読み込み中…</span>
    <span class="category-skeleton" aria-hidden="true"/>
  </div>
  <div v-else-if="status === 'error'" class="category-status">
    <span role="status">カテゴリーを読み込めませんでした。</span>
    <button type="button" @click="$emit('retry')">再読み込み</button>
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

.category-skeleton {
  display: block;
  width: min(150px, 100%);
  height: 14px;
  border-radius: 6px;
  background: #e8efe7;
}

button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  text-decoration: underline;
}
</style>
