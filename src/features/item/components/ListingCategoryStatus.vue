<script setup>
/**
 * カテゴリーの読み込み表示
 */
defineProps({ status: { type: String, required: true } });
</script>

<template>
  <div
    v-if="status === 'loading'"
    class="category-status flex-wrap align-items-baseline gap-2"
  >
    <span class="visually-hidden" role="status">カテゴリーを読み込み中…</span>
    <span class="category-skeleton d-block" aria-hidden="true" />
  </div>
</template>

<style scoped>
.category-status {
  display: flex;
  color: var(--reloop-muted);
  font-size: 0.86rem;
}

.category-skeleton {
  width: min(150px, 100%);
  height: 14px;
  border-radius: 6px;
  background: #e8efe7;
}
</style>
