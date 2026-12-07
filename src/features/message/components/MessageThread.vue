<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import LoadingButtonContent from '../../../components/ui/LoadingButtonContent.vue';

import SellerAvatar from '../../item/components/SellerAvatar.vue';

const props = defineProps({
  conversation: { type: Object, required: true },
  canSend: { type: Boolean, default: false },
  status: { type: String, default: 'loading' },
  sending: { type: Boolean, default: false },
  error: { type: String, default: '' },
  draft: { type: String, default: '' },
});
const emit = defineEmits(['back', 'send', 'update:draft']);

const heading = ref(null);
const draftInput = computed({
  get: () => props.draft,
  set: (value) => emit('update:draft', value),
});

function focusHeading() {
  if (heading.value) heading.value.focus();
}

defineExpose({ focusHeading });
const log = ref(null);
const messageCount = computed(() => props.conversation.messages.length);
const dayFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' });
const formattedMessages = computed(() => {
  let previousDay = '';
  return props.conversation.messages.map((message) => {
    const date = new Date(message.sentAt);
    const day = dayFormat.format(date);
    const dayLabel = day === previousDay ? '' : day;
    previousDay = day;
    return { ...message, dayLabel, timeLabel: timeFormat.format(date) };
  });
});

watch(messageCount, async () => {
  await nextTick();
  if (log.value) log.value.scrollTop = log.value.scrollHeight;
}, { immediate: true });

function send() {
  const text = draftInput.value.trim();
  if (text && !props.sending) emit('send', text);
}
</script>

<template>
  <section class="message-thread" aria-labelledby="thread-title">
    <header class="thread-header">
      <button type="button" class="thread-back" @click="$emit('back')" aria-label="会話一覧に戻る">←</button>
      <SellerAvatar :name="conversation.person" :src="conversation.avatarUrl || ''" decorative/>
      <div class="thread-heading">
        <h2 id="thread-title" ref="heading" tabindex="-1">{{ conversation.person }}さん</h2>
      </div>
    </header>

    <div ref="log" class="message-log" :class="{ 'is-empty': status === 'ready' && !formattedMessages.length }"
         role="log" aria-label="メッセージ履歴" tabindex="0">
      <template v-if="status === 'loading'">
        <span class="visually-hidden" role="status">メッセージを読み込み中…</span>
        <div class="thread-skeleton" aria-hidden="true">
          <span/><span/><span/>
        </div>
      </template>
      <p v-else-if="status === 'ready' && !formattedMessages.length" class="thread-state thread-empty-message">
        {{ canSend ? 'メッセージを送って、会話を始めましょう。' : 'この会話にはメッセージの履歴がありません。' }}
      </p>
      <ol v-else-if="status === 'ready'">
        <li v-for="message in formattedMessages" :key="message.id">
          <p v-if="message.dayLabel" class="message-date">{{ message.dayLabel }}</p>
          <div class="message-row" :class="{ sent: message.sender === 'self' }">
            <span class="visually-hidden">{{ message.sender === 'self' ? '自分' : conversation.person }}</span>
            <p>{{ message.text }}</p>
            <time :datetime="message.sentAt">{{ message.timeLabel }}</time>
          </div>
        </li>
      </ol>
    </div>

    <form v-if="canSend" class="message-form" @submit.prevent="send">
      <p v-if="error" class="send-error" role="alert">{{ error }}</p>
      <textarea v-model="draftInput" rows="2" maxlength="1000" aria-label="メッセージ" placeholder="メッセージを入力"></textarea>
      <button type="submit" :disabled="!draft.trim() || sending || status !== 'ready'" :aria-busy="sending">
        <LoadingButtonContent :loading="sending">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m3 11 17-7-6 17-3-7-8-3Zm8 3 9-10"/>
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
  background: #fff;
}

.thread-skeleton {
  display: grid;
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
  font-size: .85rem;
}

.message-form .send-error {
  flex-basis: 100%;
  margin: 0;
  color: #983e39;
  font-size: .85rem;
}

.thread-header,
.message-form {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px clamp(12px, 2.5vw, 22px);
}

.thread-header {
  min-height: 70px;
  border-bottom: 1px solid #e7ede6;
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

.thread-heading h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 750;
}

.message-log {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 17px clamp(12px, 3vw, 28px);
  background: #f8faf7;
}

.message-log.is-empty {
  display: grid;
  place-items: center;
}

.thread-empty-message {
  margin: 0;
  text-align: center;
}

.message-log:focus-visible {
  outline-offset: -2px;
}

.message-log ol {
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.message-date {
  width: fit-content;
  margin: 4px auto 14px;
  padding: 3px 9px;
  border-radius: 99px;
  background: #edf2ec;
  color: var(--reloop-muted);
  font-size: .72rem;
  text-align: center;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 7px;
}

.message-row.sent {
  flex-direction: row-reverse;
}

.message-row p {
  max-width: min(78%, 32em);
  margin: 0;
  padding: 9px 13px;
  border: 1px solid #e4ebe2;
  border-radius: 12px 12px 12px 4px;
  background: #fff;
  font-size: .89rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.message-row.sent p {
  border-color: #d5e8d2;
  border-radius: 12px 12px 4px 12px;
  background: #e4f0e1;
}

.message-row time {
  color: var(--reloop-muted);
  font-size: .7rem;
  white-space: nowrap;
}

.message-form {
  flex-wrap: wrap;
  border-top: 1px solid #e7ede6;
}

.message-form textarea {
  min-width: 0;
  flex: 1;
  min-height: 48px;
  max-height: 160px;
  padding: 9px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 11px;
  font-size: .88rem;
  resize: vertical;
}

.message-form button {
  display: flex;
  min-height: 40px;
  align-items: center;
  gap: 5px;
  padding: 7px 13px;
  border: 0;
  border-radius: 9px;
  background: var(--reloop-green);
  color: #fff;
  white-space: nowrap;
}

.message-form button:enabled:hover {
  background: var(--reloop-green-hover);
}

.message-form button:disabled {
  background: #edf2eb;
  color: #647369;
}

@media (max-width: 850px) {
  .thread-back {
    display: block;
  }
}
</style>
