<script setup>
/**
 * 会話一覧とメッセージ画面
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";
import { useRoute } from "vue-router";
import { useStore } from "vuex";

import { transactionMessagesApi } from "../api/transactionMessages";
import SellerAvatar from "../features/user/components/SellerAvatar.vue";
import MessageThread from "../features/message/components/MessageThread.vue";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError, retryFilters } = usePageLoadError();
const store = useStore();
const route = useRoute();
const accountUid = computed(() => store.state.auth.firebaseUid);
const activeId = ref("");
const initialPartner = ref(null);
const mobileThread = ref(false);
const thread = ref(null);
const conversationTitle = ref(null);
const drafts = reactive(Object.create(null));
const conversations = ref([]);
const messages = ref([]);
const listStatus = ref("loading");
const threadStatus = ref("loading");
const sendingId = ref("");
const sendError = ref("");
let lastConversationButton;
let session = 0;
let threadVersion = 0;
let listPending = false;
let threadPending = false;
let lastReadUid = "";
let timer;

const draft = computed({
  get: () => drafts[activeId.value] || "",
  set: (value) => {
    drafts[activeId.value] = value;
  },
});
const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const dayKey = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function previewTime(sentAt) {
  const date = new Date(sentAt);
  return dayKey.format(date) === dayKey.format(new Date())
    ? timeFormat.format(date)
    : dateFormat.format(date);
}

const displayedConversations = computed(() => {
  const partner = initialPartner.value;
  if (!partner || conversations.value.some(({ uid }) => uid === partner.uid))
    return conversations.value;
  return [partner, ...conversations.value];
});
const activeConversation = computed(() => {
  const entry = displayedConversations.value.find(
    ({ uid }) => uid === activeId.value,
  );
  return (
    entry && {
      id: entry.uid,
      person: entry.partnerName,
      avatarUrl: entry.partnerAvatarUrl,
      messages: messages.value,
    }
  );
});
const canSend = computed(() =>
  displayedConversations.value.some(
    ({ uid, canSend }) => uid === activeId.value && canSend,
  ),
);
const requestedConversation = computed(() =>
  retryFilters && retryFilters.conversation
    ? retryFilters.conversation
    : typeof route.query.conversation === "string"
    ? route.query.conversation
    : "",
);
const requestedConversationUnavailable = computed(
  () =>
    listStatus.value === "ready" &&
    requestedConversation.value &&
    !displayedConversations.value.some(
      ({ uid }) => uid === requestedConversation.value,
    ),
);
const isInboxEmpty = computed(
  () =>
    listStatus.value === "ready" &&
    !displayedConversations.value.length &&
    !requestedConversationUnavailable.value,
);

function toMessage(entry) {
  return {
    id: entry.uid,
    text: entry.text,
    sentAt: entry.sentAt,
    sender: entry.outgoing ? "self" : "partner",
  };
}

function isThreadVisible() {
  return (
    !document.hidden &&
    (mobileThread.value || !window.matchMedia("(max-width: 850px)").matches)
  );
}

async function loadConversations() {
  const uid = accountUid.value;
  if (!uid || listPending) return;
  const current = session;
  listPending = true;
  try {
    const result = await transactionMessagesApi.listConversations(uid);
    if (current !== session || uid !== accountUid.value) return;
    if (!Array.isArray(result))
      throw new Error("会話一覧の応答形式が不正です。");
    conversations.value = result;
    const target = requestedConversation.value;
    if (
      !activeId.value &&
      target &&
      route.query.contact === "1" &&
      !displayedConversations.value.some(({ uid: id }) => id === target)
    ) {
      try {
        const partner = await transactionMessagesApi.getPartner(target, uid);
        if (current !== session || uid !== accountUid.value) return;
        if (partner && partner.uid === target) initialPartner.value = partner;
      } catch {
        if (current !== session || uid !== accountUid.value) return;
      }
    }
    listStatus.value = "ready";
    if (
      activeId.value &&
      !displayedConversations.value.some(({ uid: id }) => id === activeId.value)
    ) {
      activeId.value = "";
      mobileThread.value = false;
      threadVersion++;
      threadPending = false;
    }
    if (
      !activeId.value &&
      target &&
      displayedConversations.value.some(({ uid: id }) => id === target)
    ) {
      openConversation(target, null);
    }
  } catch {
    if (
      current === session &&
      uid === accountUid.value &&
      listStatus.value !== "ready"
    ) {
      showPageLoadError("会話一覧を読み込めませんでした");
      listStatus.value = "error";
    }
  } finally {
    if (current === session) listPending = false;
  }
}

async function loadMessages() {
  const uid = accountUid.value;
  const id = activeId.value;
  if (
    !uid ||
    !id ||
    threadPending ||
    sendingId.value === id ||
    !isThreadVisible()
  )
    return;
  const version = threadVersion;
  const isCurrent = () =>
    version === threadVersion &&
    uid === accountUid.value &&
    id === activeId.value;
  threadPending = true;
  try {
    const result = await transactionMessagesApi.listMessages(id, uid);
    if (!isCurrent()) return;
    if (!Array.isArray(result))
      throw new Error("メッセージ一覧の応答形式が不正です。");
    messages.value = result.map(toMessage);
    threadStatus.value = "ready";
    const latest = [...result].reverse().find((entry) => !entry.outgoing);
    if (latest && latest.uid !== lastReadUid && isThreadVisible()) {
      try {
        await transactionMessagesApi.markRead(id, latest.uid, uid);
        if (!isCurrent()) return;
        lastReadUid = latest.uid;
        await loadConversations();
      } catch {
        // 次回の取得時に既読操作を再試行する。
      }
    }
  } catch {
    if (isCurrent() && threadStatus.value !== "ready") {
      showPageLoadError("メッセージを読み込めませんでした", {
        conversation: id,
      });
      threadStatus.value = "error";
    }
  } finally {
    if (isCurrent()) threadPending = false;
  }
}

async function openConversation(id, button) {
  lastConversationButton = button;
  mobileThread.value = true;
  if (id !== activeId.value) {
    activeId.value = id;
    threadVersion++;
    threadPending = false;
    lastReadUid = "";
    messages.value = [];
    threadStatus.value = "loading";
    sendError.value = "";
  }
  loadMessages();
  await nextTick();
  if (window.matchMedia("(max-width: 850px)").matches && thread.value)
    thread.value.focusHeading();
}

async function closeConversation() {
  mobileThread.value = false;
  await nextTick();
  const target = lastConversationButton || conversationTitle.value;
  if (target) target.focus();
}

async function sendMessage(text) {
  const id = activeId.value;
  const uid = accountUid.value;
  const current = session;
  if (
    !id ||
    !uid ||
    sendingId.value ||
    !canSend.value ||
    threadStatus.value !== "ready"
  )
    return;
  sendingId.value = id;
  sendError.value = "";
  // 送信前に開始した取得結果で会話を上書きしない。
  threadVersion++;
  threadPending = false;
  try {
    const result = await transactionMessagesApi.send(id, text, uid);
    if (current !== session || uid !== accountUid.value) return;
    if (!result || !result.uid)
      throw new Error("送信結果の応答形式が不正です。");
    if (drafts[id] === text || (drafts[id] || "").trim() === text)
      drafts[id] = "";
    if (activeId.value === id)
      messages.value = [...messages.value, toMessage(result)];
    loadConversations();
  } catch (error) {
    if (
      current === session &&
      uid === accountUid.value &&
      id === activeId.value
    ) {
      sendError.value =
        (error.status && error.status < 500 && error.message) ||
        "メッセージを送信できませんでした。";
    }
  } finally {
    if (current === session) sendingId.value = "";
  }
}

function refreshVisible() {
  if (!document.hidden) {
    loadConversations();
    loadMessages();
  }
}

watch(
  accountUid,
  () => {
    session++;
    threadVersion++;
    listPending = false;
    threadPending = false;
    sendingId.value = "";
    conversations.value = [];
    initialPartner.value = null;
    messages.value = [];
    activeId.value = "";
    mobileThread.value = false;
    lastReadUid = "";
    lastConversationButton = null;
    sendError.value = "";
    listStatus.value = "loading";
    threadStatus.value = "loading";
    Object.keys(drafts).forEach((id) => {
      delete drafts[id];
    });
    loadConversations();
  },
  { immediate: true },
);

onMounted(() => {
  timer = window.setInterval(refreshVisible, 5000);
  document.addEventListener("visibilitychange", refreshVisible);
});
onBeforeUnmount(() => {
  session++;
  threadVersion++;
  window.clearInterval(timer);
  document.removeEventListener("visibilitychange", refreshVisible);
});
</script>

<template>
  <div class="message-page d-grid w-100 h-100 mx-auto">
    <h1>メッセージ</h1>
    <section
      v-if="isInboxEmpty"
      class="inbox-empty d-grid text-center"
      aria-labelledby="inbox-empty-title"
    >
      <div class="inbox-empty-icon d-grid mb-1" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="32"
          height="32"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M4 5h16v11H9l-5 4V5Zm4 4h8m-8 3h5" />
        </svg>
      </div>
      <h2 id="inbox-empty-title" class="m-0 fw-bold">会話はまだありません</h2>
      <p class="m-0">詳細ページから出品者に問い合わせてみましょう。</p>
      <RouterLink
        class="btn inbox-empty-action d-inline-flex align-items-center justify-content-center mt-2"
        :to="{ name: 'item-search' }"
        >アイテムを探す</RouterLink
      >
    </section>
    <div
      v-else
      class="message-layout d-grid overflow-hidden bg-white"
      :class="{ 'show-thread': mobileThread }"
    >
      <section class="conversation-panel" aria-labelledby="conversation-title">
        <h2 id="conversation-title" ref="conversationTitle" tabindex="-1">
          会話一覧
        </h2>
        <p
          v-if="requestedConversationUnavailable"
          class="conversation-state"
          role="status"
        >
          会話を開けませんでした。
        </p>
        <template v-if="listStatus === 'loading'">
          <span class="visually-hidden" role="status">会話を読み込み中…</span>
          <ul
            class="conversation-skeleton d-grid list-unstyled m-0"
            aria-hidden="true"
          >
            <li v-for="row in 4" :key="row" class="d-grid align-items-center">
              <span />
              <div>
                <span />
                <span />
              </div>
            </li>
          </ul>
        </template>
        <ul
          v-else-if="displayedConversations.length"
          class="d-grid list-unstyled m-0"
        >
          <li
            v-for="conversation in displayedConversations"
            :key="conversation.uid"
          >
            <button
              type="button"
              class="conversation position-relative d-grid w-100 align-items-center border-0 text-start"
              :aria-pressed="activeId === conversation.uid"
              @click="openConversation(conversation.uid, $event.currentTarget)"
            >
              <SellerAvatar
                :name="conversation.partnerName"
                :src="conversation.partnerAvatarUrl || ''"
                decorative
              />
              <span class="conversation-copy d-grid gap-1">
                <span class="conversation-heading d-grid align-items-baseline">
                  <strong class="text-truncate"
                    >{{ conversation.partnerName }}さん</strong
                  >
                  <time
                    v-if="conversation.latestSentAt"
                    :datetime="conversation.latestSentAt"
                    >{{ previewTime(conversation.latestSentAt) }}</time
                  >
                </span>
                <span class="last-message text-truncate">{{
                  conversation.latestText || "メッセージはまだありません"
                }}</span>
              </span>
              <span
                v-if="conversation.unread"
                class="unread position-absolute rounded-circle"
              >
                <span class="visually-hidden">未読</span>
              </span>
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
        :can-send="canSend"
        :status="threadStatus"
        :sending="Boolean(sendingId)"
        :error="sendError"
        @back="closeConversation"
        @send="sendMessage"
      />
      <div v-else class="thread-empty p-3 text-center">
        <svg
          viewBox="0 0 24 24"
          width="34"
          height="34"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 5h16v11H9l-5 4V5Zm4 4h8m-8 3h5" />
        </svg>
        <p class="m-0">会話を選択すると、メッセージが表示されます。</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.message-page {
  grid-template-rows: auto minmax(0, 1fr);
  max-width: 1100px;
  min-height: 340px;
}

h1 {
  margin: 0 0 17px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.message-layout {
  --message-panel-background: #fbfcf9;
  grid-template-columns: clamp(235px, 28%, 290px) minmax(0, 1fr);
  min-height: 0;
  border: 1px solid #dce7da;
  border-radius: 24px;
  box-shadow: 0 12px 36px #243f2810;
}

.inbox-empty {
  align-self: safe center;
  justify-items: center;
  gap: 14px;
  padding: clamp(36px, 7vw, 84px) clamp(16px, 4vw, 32px);
  border-radius: 18px;
  background: radial-gradient(ellipse at top, #edf5eb, #fff 72%);
}

.inbox-empty-icon {
  width: 68px;
  aspect-ratio: 1;
  place-items: center;
  border-radius: 22px;
  background: #dfede0;
  color: var(--reloop-green);
}

.inbox-empty h2 {
  font-size: clamp(1.2rem, 2.5vw, 1.5rem);
}

.inbox-empty p {
  max-width: 29em;
  color: var(--reloop-muted);
  font-size: 0.9rem;
  line-height: 1.65;
}

.inbox-empty-action {
  --bs-btn-padding-y: 8px;
  --bs-btn-padding-x: 20px;
  --bs-btn-border-radius: 10px;
  --bs-btn-border-width: 0;
  --bs-btn-color: #fff;
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--reloop-green-hover);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 44px;
}

.conversation-panel {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 22px 14px;
  background: var(--message-panel-background);
  border-inline-end: 1px solid #e2eadf;
}

.conversation-panel h2 {
  margin: 1px 10px 20px;
  font-size: 1rem;
  font-weight: 750;
}

.conversation-skeleton li {
  min-height: 76px;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 11px;
  padding: 9px 10px;
}

.conversation-skeleton span {
  display: block;
  height: 12px;
  border-radius: 6px;
  background: #e8efe7;
}

.conversation-skeleton li > span {
  height: 40px;
  border-radius: 50%;
}

.conversation-skeleton li div span:first-child {
  width: 52%;
  margin-bottom: 7px;
}

.conversation-skeleton li div span:last-child {
  width: 72%;
}

.conversation-state {
  margin: 10px;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.conversation-panel ul {
  gap: 7px;
}

.conversation {
  min-height: 68px;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 11px;
  padding: 9px 11px;
  border-radius: 15px;
  background: transparent;
  color: var(--reloop-ink);
}

.conversation:hover {
  background: #f5f8f3;
}

.conversation[aria-pressed="true"] {
  background: #e6f0e3;
  box-shadow: inset 0 0 0 1px #d4e5d0;
}

.conversation[aria-pressed="true"]::before {
  position: absolute;
  inset-block: 15px;
  inset-inline-start: 0;
  width: 3px;
  border-radius: 4px;
  background: #f58220;
  content: "";
}

.conversation:focus-visible {
  outline-offset: -2px;
}

.conversation-copy,
.conversation-heading {
  min-width: 0;
}

.conversation-copy {
  font-size: 0.9rem;
}

.conversation-heading {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 6px;
}

.conversation-heading time {
  color: var(--reloop-muted);
  font-size: 0.69rem;
}

.last-message {
  color: var(--reloop-muted);
  font-size: 0.76rem;
  padding-inline-end: 13px;
}

.unread {
  right: 11px;
  bottom: 14px;
  width: 7px;
  height: 7px;
  background: var(--reloop-green);
}

.thread-empty {
  display: grid;
  min-width: 0;
  min-height: 0;
  place-content: center;
  justify-items: center;
  gap: 10px;
  background: #f8faf7;
  color: var(--reloop-muted);
}

.thread-empty svg {
  color: var(--reloop-green);
}

.thread-empty p {
  font-size: 0.88rem;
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
