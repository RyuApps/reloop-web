<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';

import NotificationRow from '../features/notification/components/NotificationRow.vue';

const store = useStore();
const unreadOnly = ref(false);
const unreadCount = computed(() => store.getters['notifications/unreadCount']);
const entries = computed(() => store.state.notifications.entries
  .filter(({ unread }) => !unreadOnly.value || unread)
  .sort((left, right) => Date.parse(right.sentAt) - Date.parse(left.sentAt)));
const dateFormat = new Intl.DateTimeFormat('ja-JP', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
</script>

<template>
  <div class="notification-page">
    <header class="page-heading">
      <h1>お知らせ</h1>
      <button
        class="read-button"
        type="button"
        :disabled="!unreadCount"
        @click="store.commit('notifications/markAllRead')"
      >すべて既読にする</button>
    </header>

    <div class="notification-filters" role="group" aria-label="お知らせの表示">
      <button type="button" :aria-pressed="!unreadOnly" @click="unreadOnly = false">すべて</button>
      <button type="button" :aria-pressed="unreadOnly" @click="unreadOnly = true">
        未読 <span>{{ unreadCount }}</span>
      </button>
    </div>

    <ul v-if="entries.length" class="notification-list" aria-label="お知らせ一覧">
      <li v-for="entry in entries" :key="entry.id">
        <NotificationRow
          :entry="entry"
          :time-label="dateFormat.format(new Date(entry.sentAt))"
          @open="store.commit('notifications/markRead', entry.id)"
        />
      </li>
    </ul>

    <p v-else class="notification-empty" role="status">
      {{ unreadOnly ? '未読のお知らせはありません。' : 'お知らせはありません。' }}
    </p>
  </div>
</template>

<style scoped>
.notification-page {
  max-width: 900px;
  margin-inline: auto;
}

.page-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 17px;
}

h1 {
  margin: 0;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.read-button {
  min-height: 40px;
  padding: 7px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 9px;
  background: #fff;
  color: var(--reloop-green);
  font-size: .85rem;
}

.read-button:enabled:hover {
  background: #edf5eb;
}

.read-button:disabled {
  opacity: .55;
}

.notification-filters {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}

.notification-filters button {
  padding: 7px 13px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 99px;
  background: #fff;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.notification-filters button[aria-pressed='true'] {
  border-color: #c9ddc9;
  background: #e5f0e2;
  color: var(--reloop-green);
  font-weight: 650;
}

.notification-filters span {
  margin-inline-start: 3px;
  font-variant-numeric: tabular-nums;
}

.notification-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.notification-empty {
  padding: 42px 14px;
  border-radius: 12px;
  background: #fff;
  color: var(--reloop-muted);
  text-align: center;
}
</style>
