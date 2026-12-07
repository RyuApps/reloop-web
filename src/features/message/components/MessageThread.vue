<script setup>
/**
 * メッセージ履歴と入力欄
 */
import { computed, nextTick, ref, watch } from "vue";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import SellerAvatar from "../../user/components/SellerAvatar.vue";

const props = defineProps({
  floating: Boolean,
  conversation: { type: Object, required: true },
  canSend: { type: Boolean, default: false },
  status: { type: String, default: "loading" },
  sending: { type: Boolean, default: false },
  error: { type: String, default: "" },
  draft: { type: String, default: "" },
});
const emit = defineEmits(["back", "send", "update:draft"]);

const heading = ref(null);
const draftInput = computed({
  get: () => props.draft,
  set: (value) => emit("update:draft", value),
});

function focusHeading() {
  if (heading.value) heading.value.focus();
}

defineExpose({ focusHeading });
const log = ref(null);
const messageCount = computed(() => props.conversation.messages.length);
const dayFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "long",
  day: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
});
const formattedMessages = computed(() => {
  let previousDay = "";
  return props.conversation.messages.map((message) => {
    const date = new Date(message.sentAt);
    const day = dayFormat.format(date);
    const dayLabel = day === previousDay ? "" : day;
    previousDay = day;
    return { ...message, dayLabel, timeLabel: timeFormat.format(date) };
  });
});

watch(
  messageCount,
  async () => {
    await nextTick();
    if (log.value) log.value.scrollTop = log.value.scrollHeight;
  },
  { immediate: true },
);

function send() {
  const text = draftInput.value.trim();
  if (text && !props.sending) emit("send", text);
}
</script>

<template>
  <section class="message-thread" aria-labelledby="thread-title">
    <header class="thread-header d-flex align-items-center">
      <button
        v-if="!floating"
        type="button"
        class="thread-back"
        @click="$emit('back')"
        aria-label="会話一覧に戻る"
      >
        ←
      </button>
      <SellerAvatar
        :name="conversation.person"
        :src="conversation.avatarUrl || ''"
        decorative
      />
      <div class="thread-heading">
        <h2 id="thread-title" ref="heading" tabindex="-1">
          {{ conversation.person }}さん
        </h2>
      </div>
      <button
        v-if="floating"
        type="button"
        class="thread-close ms-auto"
        aria-label="閉じる"
        :disabled="sending"
        @click="$emit('back')"
      >
        ×
      </button>
    </header>

    <div
      ref="log"
      class="message-log"
      :class="{ 'is-empty': status === 'ready' && !formattedMessages.length }"
      role="log"
      aria-label="メッセージ履歴"
      tabindex="0"
    >
      <template v-if="status === 'loading'">
        <span class="visually-hidden" role="status"
          >メッセージを読み込み中…</span
        >
        <div class="thread-skeleton d-grid" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </template>
      <p
        v-else-if="status === 'ready' && !formattedMessages.length"
        class="thread-state thread-empty-message text-center"
      >
        {{
          canSend
            ? "メッセージを送って、会話を始めましょう。"
            : "この会話にはメッセージの履歴がありません。"
        }}
      </p>
      <ol v-else-if="status === 'ready'">
        <li v-for="message in formattedMessages" :key="message.id">
          <p v-if="message.dayLabel" class="message-date text-center">
            {{ message.dayLabel }}
          </p>
          <div class="message-row" :class="{ sent: message.sender === 'self' }">
            <span class="visually-hidden">{{
              message.sender === "self" ? "自分" : conversation.person
            }}</span>
            <p>{{ message.text }}</p>
            <time :datetime="message.sentAt">{{ message.timeLabel }}</time>
          </div>
        </li>
      </ol>
    </div>

    <form
      v-if="canSend"
      class="message-form d-grid align-items-stretch gap-2 bg-white"
      @submit.prevent="send"
    >
      <p v-if="error" class="send-error" role="alert">{{ error }}</p>
      <textarea
        v-model="draftInput"
        rows="2"
        maxlength="1000"
        aria-label="メッセージ"
        placeholder="メッセージを入力"
      ></textarea>
      <button
        type="submit"
        class="btn send-button d-flex align-items-center justify-content-center border-0 text-nowrap"
        :disabled="!draft.trim() || sending || status !== 'ready'"
        :aria-busy="sending"
      >
        <LoadingButtonContent :loading="sending">
          <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m3 11 17-7-6 17-3-7-8-3Zm8 3 9-10" />
          </svg>
          送信
        </LoadingButtonContent>
      </button>
    </form>
  </section>
</template>

<style scoped>
.message-thread {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: #f1f5ef;
}

.thread-skeleton {
  gap: 12px;
}

.thread-skeleton span {
  width: min(58%, 220px);
  height: 39px;
  border-radius: 12px;
  background: #e8efe7;
}

.thread-skeleton span:nth-child(2) {
  width: min(42%, 170px);
  justify-self: end;
}

.thread-skeleton span:last-child {
  width: min(48%, 185px);
}

.thread-state {
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.message-form .send-error {
  grid-column: 1 / -1;
  margin: 0;
  color: #983e39;
  font-size: 0.85rem;
}

.thread-header {
  gap: 12px;
  min-height: 72px;
  padding: 13px clamp(14px, 2.5vw, 28px);
  border-bottom: 1px solid #e2eadf;
  background: var(--message-panel-background);
  color: var(--reloop-ink);
}

.thread-back {
  display: none;
  width: 32px;
  height: 36px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
}

.thread-close {
  width: 36px;
  height: 36px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: #eaf0e8;
  color: var(--reloop-green);
  font-size: 1.4rem;
  line-height: 1;
}

.thread-close:enabled:hover {
  background: #e0ecdd;
}

.thread-heading h2 {
  margin: 0;
  font-size: 1.06rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.message-log {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 24px clamp(14px, 3vw, 32px) 16px;
  background-image: radial-gradient(circle at 16% 18%, #fff9, transparent 38%),
    radial-gradient(circle, #28604515 1px, transparent 1.5px);
  background-size: auto, 22px 22px;
}

.message-log.is-empty {
  display: grid;
  place-items: center;
}

.thread-empty-message {
  margin: 0;
}

.message-log:focus-visible {
  outline-offset: -2px;
}

.message-log ol {
  display: grid;
  gap: 16px;
  width: min(100%, 760px);
  margin: auto auto 0;
  padding: 0;
  list-style: none;
}

.message-date {
  width: fit-content;
  margin: 4px auto 14px;
  padding: 3px 10px;
  border-radius: 99px;
  background: #fff;
  box-shadow: 0 1px 3px #19352513;
  color: var(--reloop-muted);
  font-size: 0.72rem;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.message-row.sent {
  flex-direction: row-reverse;
}

.message-row p {
  max-width: min(78%, 32em);
  margin: 0;
  padding: 8px 13px;
  border-radius: 15px 15px 15px 5px;
  background: #fff;
  box-shadow: 0 1px 2px #1935250d;
  font-size: 0.89rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.message-row.sent p {
  border-radius: 15px 15px 5px 15px;
  background: #276a49;
  color: #fff;
}

.message-row time {
  padding-bottom: 2px;
  color: var(--reloop-muted);
  font-size: 0.7rem;
  white-space: nowrap;
}

.message-form {
  grid-template-columns: minmax(0, 1fr) auto;
  margin: 8px clamp(10px, 2.5vw, 22px) 14px;
  padding: 6px;
  border: 1px solid #dde7da;
  border-radius: 17px;
  box-shadow: 0 4px 16px #243f2810;
}

.message-form:focus-within {
  border-color: var(--reloop-green);
}

.message-form textarea {
  min-width: 0;
  width: 100%;
  min-height: 42px;
  max-height: 160px;
  padding: 9px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  font-size: 0.88rem;
  resize: vertical;
}

.message-form textarea:focus-visible {
  outline-offset: -2px;
}

.send-button {
  --bs-btn-padding-y: 7px;
  --bs-btn-padding-x: 13px;
  --bs-btn-border-radius: 9px;
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--reloop-green-hover);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-disabled-bg: #edf2eb;
  --bs-btn-disabled-color: #647369;
  --bs-btn-disabled-opacity: 1;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 40px;
  gap: 5px;
}

@media (max-width: 850px) {
  .thread-back {
    display: block;
  }
}
</style>
