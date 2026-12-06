<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import SellerAvatar from '../features/item/components/SellerAvatar.vue';
import { listingSamples } from '../features/item/listingSamples';
import MessageThread from '../features/message/components/MessageThread.vue';

const store = useStore();
const route = useRoute();
const itemsById = new Map(listingSamples.map((item) => [item.id, item]));
const activeId = ref('');
const mobileThread = ref(false);
const thread = ref(null);
const conversationTitle = ref(null);
const drafts = reactive({});
let lastConversationButton;
const draft = computed({
  get: () => drafts[activeId.value] || '',
  set: (value) => { drafts[activeId.value] = value; },
});
const dateFormat = new Intl.DateTimeFormat('ja-JP', { month: 'numeric', day: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('ja-JP', { hour: '2-digit', minute: '2-digit' });

function previewTime(sentAt) {
  const date = new Date(sentAt);
  return date.toDateString() === new Date().toDateString() ? timeFormat.format(date) : dateFormat.format(date);
}

const conversations = computed(() => store.state.messages.conversations
  .filter(({ itemId }) => itemsById.has(itemId))
  .map((conversation) => ({
    ...conversation,
    latest: conversation.messages[conversation.messages.length - 1],
  }))
  .sort((left, right) => new Date(right.latest.sentAt) - new Date(left.latest.sentAt)));
const activeConversation = computed(() => conversations.value.find(({ id }) => id === activeId.value));

async function openConversation(id, button) {
  lastConversationButton = button;
  activeId.value = id;
  mobileThread.value = true;
  store.commit('messages/markRead', id);
  await nextTick();
  if (window.matchMedia('(max-width: 850px)').matches && thread.value) thread.value.focusHeading();
}

async function closeConversation() {
  mobileThread.value = false;
  await nextTick();
  const target = lastConversationButton || conversationTitle.value;
  if (target) target.focus();
}

onMounted(() => {
  const id = route.query.conversation;
  if (conversations.value.some((conversation) => conversation.id === id)) openConversation(id, null);
});

function sendMessage(text) {
  store.commit('messages/sendMessage', { id: activeId.value, text });
}
</script>

<template>
  <div class="message-page">
    <h1>メッセージ</h1>
    <div class="message-layout" :class="{ 'show-thread': mobileThread }">
      <section class="conversation-panel" aria-labelledby="conversation-title">
        <h2 id="conversation-title" ref="conversationTitle" tabindex="-1">会話一覧</h2>
        <ul>
          <li v-for="conversation in conversations" :key="conversation.id">
            <button
              type="button"
              class="conversation"
              :aria-pressed="activeId === conversation.id"
              @click="openConversation(conversation.id, $event.currentTarget)"
            >
              <SellerAvatar :name="conversation.person" decorative/>
              <span class="conversation-copy">
                <span class="conversation-heading">
                  <strong>{{ conversation.person }}さん</strong>
                  <time :datetime="conversation.latest.sentAt">{{ previewTime(conversation.latest.sentAt) }}</time>
                </span>
                <span class="conversation-item">{{ itemsById.get(conversation.itemId).name }}</span>
                <span class="last-message">{{ conversation.latest.text }}</span>
              </span>
              <span v-if="conversation.unread" class="unread"><span class="visually-hidden">未読</span></span>
            </button>
          </li>
        </ul>
      </section>

      <MessageThread
        v-if="activeConversation"
        :key="activeConversation.id"
        ref="thread"
        v-model:draft="draft"
        :conversation="activeConversation"
        :item="itemsById.get(activeConversation.itemId)"
        @back="closeConversation"
        @send="sendMessage"
      />
      <div v-else class="thread-empty">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 5h16v11H9l-5 4V5Zm4 4h8m-8 3h5"/>
        </svg>
        <p>会話を選択すると、メッセージが表示されます。</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.message-page {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  width: 100%;
  max-width: 1100px;
  height: 100%;
  min-height: 340px;
  margin-inline: auto;
}

h1 {
  margin: 0 0 17px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.message-layout {
  display: grid;
  grid-template-columns: minmax(235px, .95fr) minmax(0, 2.15fr);
  min-height: 0;
  overflow: hidden;
  border: 1px solid #e1e8de;
  border-radius: 18px;
  background: #fff;
}

.conversation-panel {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 10px;
  border-inline-end: 1px solid #e7ede6;
}

.conversation-panel h2 {
  margin: 4px 10px 13px;
  font-size: .94rem;
  font-weight: 750;
}

.conversation-panel ul {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.conversation {
  position: relative;
  display: grid;
  width: 100%;
  min-height: 76px;
  grid-template-columns: 40px minmax(0, 1fr);
  align-items: center;
  gap: 11px;
  padding: 9px 10px;
  border: 1px solid transparent;
  border-radius: 11px;
  background: transparent;
  color: var(--reloop-ink);
  text-align: left;
}

.conversation:hover {
  background: #f5f8f3;
}

.conversation[aria-pressed='true'] {
  border-color: #dce9da;
  background: #ecf4e9;
}

.conversation:focus-visible {
  outline-offset: -2px;
}

.conversation-copy,
.conversation-heading {
  display: grid;
  min-width: 0;
}

.conversation-copy {
  gap: 2px;
  font-size: .9rem;
}

.conversation-heading {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 6px;
}

.conversation-heading time {
  color: var(--reloop-muted);
  font-size: .69rem;
}

.conversation-heading strong,
.conversation-item,
.last-message {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conversation-item,
.last-message {
  color: var(--reloop-muted);
  font-size: .76rem;
}

.conversation-item {
  color: var(--reloop-green);
}

.last-message {
  padding-inline-end: 13px;
}

.unread {
  position: absolute;
  right: 11px;
  bottom: 14px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--reloop-green);
}

.thread-empty {
  display: grid;
  min-width: 0;
  min-height: 0;
  place-content: center;
  justify-items: center;
  gap: 10px;
  padding: 16px;
  background: #f8faf7;
  color: var(--reloop-muted);
  text-align: center;
}

.thread-empty svg {
  color: var(--reloop-green);
}

.thread-empty p {
  margin: 0;
  font-size: .88rem;
}

@media (max-width: 850px) {
  .message-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .conversation-panel {
    border-inline-end: 0;
  }

  .message-layout:not(.show-thread) .message-thread,
  .message-layout.show-thread .conversation-panel,
  .thread-empty {
    display: none;
  }
}
</style>
