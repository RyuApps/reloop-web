<script setup>
import { computed, ref, watch } from 'vue';
import { useStore } from 'vuex';

import NotificationRow from '../features/notification/components/NotificationRow.vue';

import { usePageLoadError } from '../router/usePageLoadError';

const { showPageLoadError } = usePageLoadError();
const store = useStore();
const unreadOnly = ref(false);
const inbox = computed(() => store.state.notifications);
watch(() => inbox.value.status, (status) => {
  if (status === 'error') showPageLoadError('お知らせを読み込めませんでした');
});
const unreadCount = computed(() => store.getters['notifications/unreadCount']);
const entries = computed(() => inbox.value.entries.filter(({ unread }) => !unreadOnly.value || unread));
const dateFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  hourCycle: 'h23',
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
        :disabled="!unreadCount || Boolean(inbox.pending)"
        @click="store.dispatch('notifications/markRead')"
      >すべて既読にする</button>
    </header>

    <div class="notification-filters" role="group" aria-label="お知らせの表示">
      <button type="button" :aria-pressed="!unreadOnly" @click="unreadOnly = false">すべて</button>
      <button type="button" :aria-pressed="unreadOnly" @click="unreadOnly = true">
        未読 <span>{{ unreadCount }}</span>
      </button>
    </div>

    <p v-if="inbox.error" class="notification-empty" role="alert">{{ inbox.error }}</p>
    <template v-if="inbox.status === 'loading'">
      <span class="visually-hidden" role="status">お知らせを読み込み中…</span>
      <ul class="notification-list" aria-hidden="true">
        <li v-for="entry in 3" :key="entry" class="notification-skeleton"><span/><div><span/><span/></div></li>
      </ul>
    </template>
    <ul v-else-if="entries.length" class="notification-list" aria-label="お知らせ一覧">
      <li v-for="entry in entries" :key="entry.id">
        <NotificationRow
          :entry="entry"
          :time-label="dateFormat.format(new Date(entry.sentAt))"
          @open="store.dispatch('notifications/markRead', entry.id)"
        />
      </li>
    </ul>

    <p v-else-if="inbox.status === 'ready'" class="notification-empty" role="status">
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

.notification-skeleton {
  display: grid;
  min-height: 80px;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 11px;
  padding: 13px 14px;
  border-radius: 12px;
  background: #fff;
}

.notification-skeleton span {
  display: block;
  height: 12px;
  border-radius: 6px;
  background: #e8efe7;
}

.notification-skeleton > span {
  height: 42px;
  border-radius: 12px;
}

.notification-skeleton div span:first-child {
  width: 52%;
  margin-bottom: 9px;
}

.notification-skeleton div span:last-child {
  width: 37%;
}

.notification-empty {
  padding: 42px 14px;
  border-radius: 12px;
  background: #fff;
  color: var(--reloop-muted);
  text-align: center;
}
</style>
