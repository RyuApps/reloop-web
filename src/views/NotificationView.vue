<script setup>
/**
 * お知らせ一覧画面
 */
import { computed, ref, watch } from "vue";
import { useStore } from "vuex";

import NotificationRow from "../features/notification/components/NotificationRow.vue";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const store = useStore();
const unreadOnly = ref(false);
const inbox = computed(() => store.state.notifications);
watch(
  () => inbox.value.status,
  (status) => {
    if (status === "error") showPageLoadError("お知らせを読み込めませんでした");
  },
);
const unreadCount = computed(() => store.getters["notifications/unreadCount"]);
const entries = computed(() =>
  inbox.value.entries.filter(({ unread }) => !unreadOnly.value || unread),
);
const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hourCycle: "h23",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
</script>

<template>
  <div class="notification-page mx-auto">
    <header
      class="page-heading d-flex flex-wrap align-items-center justify-content-between"
    >
      <h1 class="m-0">お知らせ</h1>
      <button
        class="btn read-button"
        type="button"
        :disabled="!unreadCount || Boolean(inbox.pending)"
        @click="store.dispatch('notifications/markRead')"
      >
        すべて既読にする
      </button>
    </header>

    <div
      class="notification-filters d-flex gap-2"
      role="group"
      aria-label="お知らせの表示"
    >
      <button
        type="button"
        class="btn notification-filter rounded-pill"
        :class="{ active: !unreadOnly }"
        :aria-pressed="!unreadOnly"
        @click="unreadOnly = false"
      >
        すべて
      </button>
      <button
        type="button"
        class="btn notification-filter rounded-pill"
        :class="{ active: unreadOnly }"
        :aria-pressed="unreadOnly"
        @click="unreadOnly = true"
      >
        未読 <span>{{ unreadCount }}</span>
      </button>
    </div>

    <p
      v-if="inbox.error"
      class="notification-empty text-center bg-white"
      role="alert"
    >
      {{ inbox.error }}
    </p>
    <template v-if="inbox.status === 'loading'">
      <span class="visually-hidden" role="status">お知らせを読み込み中…</span>
      <ul
        class="notification-list d-grid gap-2 m-0 list-unstyled"
        aria-hidden="true"
      >
        <li
          v-for="entry in 3"
          :key="entry"
          class="notification-skeleton d-grid align-items-center bg-white"
        >
          <span />
          <div>
            <span />
            <span />
          </div>
        </li>
      </ul>
    </template>
    <ul
      v-else-if="entries.length"
      class="notification-list d-grid gap-2 m-0 list-unstyled"
      aria-label="お知らせ一覧"
    >
      <li v-for="entry in entries" :key="entry.id">
        <NotificationRow
          :entry="entry"
          :time-label="dateFormat.format(new Date(entry.sentAt))"
          @open="store.dispatch('notifications/markRead', entry.id)"
        />
      </li>
    </ul>

    <p
      v-else-if="inbox.status === 'ready'"
      class="notification-empty text-center bg-white"
      role="status"
    >
      {{
        unreadOnly ? "未読のお知らせはありません。" : "お知らせはありません。"
      }}
    </p>
  </div>
</template>

<style scoped>
.notification-page {
  max-width: 900px;
}

.page-heading {
  gap: 10px;
  margin-bottom: 17px;
}

h1 {
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.read-button,
.notification-filter {
  --bs-btn-padding-y: 7px;
  --bs-btn-font-size: 0.85rem;
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-bg: #fff;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.read-button {
  --bs-btn-padding-x: 11px;
  --bs-btn-border-radius: 9px;
  --bs-btn-color: var(--reloop-green);
  --bs-btn-hover-bg: #edf5eb;
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-disabled-opacity: 0.55;
  min-height: 40px;
}

.notification-filters {
  margin-bottom: 14px;
}

.notification-filter {
  --bs-btn-padding-x: 13px;
  --bs-btn-color: var(--reloop-muted);
  --bs-btn-hover-bg: var(--bs-btn-bg);
  --bs-btn-active-color: var(--reloop-green);
  --bs-btn-active-bg: #e5f0e2;
  --bs-btn-active-border-color: #c9ddc9;
}

.notification-filter.active {
  font-weight: 650;
}

.notification-filters span {
  margin-inline-start: 3px;
  font-variant-numeric: tabular-nums;
}

.notification-skeleton {
  min-height: 80px;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 11px;
  padding: 13px 14px;
  border-radius: 12px;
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
  color: var(--reloop-muted);
}
</style>
