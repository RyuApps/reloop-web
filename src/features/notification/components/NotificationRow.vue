<script setup>
/**
 * お知らせ一覧の行
 */
import { RouterLink } from "vue-router";

defineProps({
  entry: { type: Object, required: true },
  timeLabel: { type: String, required: true },
});

const emit = defineEmits(["open"]);

function openNotification(event) {
  if (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  ) {
    emit("open");
  }
}
</script>

<template>
  <component
    :is="entry.target ? RouterLink : 'button'"
    class="notification-row text-start align-items-center border-0 text-decoration-none"
    :to="entry.target || undefined"
    :type="entry.target ? undefined : 'button'"
    @click="openNotification"
  >
    <span
      class="notification-icon"
      :class="{ 'message-icon': entry.kind === 'message' }"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          v-if="entry.kind === 'message'"
          d="M4 5h16v11H9l-5 4V5Zm4 4h8m-8 3h5"
        />
        <path v-else d="M3 8h17l-4-4M21 16H4l4 4" />
      </svg>
    </span>
    <span class="notification-copy d-grid">
      <span class="notification-meta d-flex align-items-center">
        {{
          entry.kind === "message"
            ? "メッセージ"
            : entry.kind === "transaction"
            ? "取引"
            : "運営"
        }}
        <span v-if="entry.unread" class="unread-dot rounded-circle">
          <span class="visually-hidden">未読</span>
        </span>
      </span>
      <span class="notification-title">{{ entry.title }}</span>
      <span class="notification-description">{{ entry.description }}</span>
    </span>
    <time :datetime="entry.sentAt">{{ timeLabel }}</time>
    <svg
      v-if="entry.target"
      class="notification-arrow"
      viewBox="0 0 20 20"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="m8 5 5 5-5 5" />
    </svg>
  </component>
</template>

<style scoped>
.notification-row {
  display: grid;
  width: 100%;
  grid-template-columns: 42px minmax(0, 1fr) auto auto;
  gap: 11px;
  padding: 13px 14px;
  border-radius: 12px;
  background: #fff;
  color: var(--reloop-ink);
}

.notification-icon {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 12px;
  background: #edf4eb;
  color: var(--reloop-green);
}

.message-icon {
  background: #edf3f8;
  color: #365b78;
}

.notification-copy {
  gap: 3px;
}

.notification-meta {
  gap: 7px;
}

.notification-meta,
.notification-description,
time {
  color: var(--reloop-muted);
  font-size: 0.78rem;
}

.notification-title {
  font-size: 0.94rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.unread-dot {
  width: 7px;
  height: 7px;
  background: var(--reloop-green);
}

.notification-arrow {
  color: var(--reloop-green);
}

@media (max-width: 590px) {
  .notification-row {
    grid-template-columns: 42px minmax(0, 1fr) auto;
  }
  time {
    grid-column: 2;
  }
  .notification-arrow {
    grid-column: 3;
    grid-row: 1;
  }
}
</style>
