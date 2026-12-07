<script setup>
/**
 * 問い合わせのチャットダイアログ
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useStore } from "vuex";

import { transactionMessagesApi } from "../../../api/transactionMessages";
import { usePageLoadError } from "../../../router/usePageLoadError";
import MessageThread from "./MessageThread.vue";

const props = defineProps({
  partnerUid: { type: String, required: true },
  partnerName: { type: String, required: true },
  partnerAvatarUrl: { type: String, default: "" },
  draft: { type: String, default: "" },
});
const emit = defineEmits(["close", "update:draft"]);
const store = useStore();
const { showPageLoadError } = usePageLoadError();
const dialog = ref(null);
const thread = ref(null);
const partner = ref(null);
const messages = ref([]);
const status = ref("loading");
const sending = ref(false);
const error = ref("");
const viewer = store.state.auth.firebaseUid;
let closed = false;
let refreshing = false;
let version = 0;
let lastReadUid = "";
let timer;

const conversation = computed(() => ({
  id: props.partnerUid,
  person: partner.value ? partner.value.partnerName : props.partnerName,
  avatarUrl: partner.value
    ? partner.value.partnerAvatarUrl
    : props.partnerAvatarUrl,
  messages: messages.value,
}));

function isCurrent() {
  return !closed && viewer === store.state.auth.firebaseUid;
}

function toMessage(entry) {
  return {
    id: entry.uid,
    text: entry.text,
    sentAt: entry.sentAt,
    sender: entry.outgoing ? "self" : "partner",
  };
}

async function refreshMessages() {
  if (!viewer || !isCurrent() || refreshing || sending.value || document.hidden)
    return;

  const requestVersion = version;
  refreshing = true;
  try {
    const [profile, entries] = await Promise.all([
      partner.value ||
        transactionMessagesApi.getPartner(props.partnerUid, viewer),
      transactionMessagesApi.listMessages(props.partnerUid, viewer),
    ]);
    if (!isCurrent() || requestVersion !== version) return;
    if (
      !profile ||
      profile.uid !== props.partnerUid ||
      !Array.isArray(entries)
    ) {
      throw new Error("会話の応答形式が不正です。");
    }
    partner.value = profile;
    messages.value = entries.map(toMessage);
    status.value = "ready";

    const latest = [...entries].reverse().find((entry) => !entry.outgoing);
    if (latest && latest.uid !== lastReadUid && !document.hidden) {
      try {
        await transactionMessagesApi.markRead(
          props.partnerUid,
          latest.uid,
          viewer,
        );
        if (isCurrent()) lastReadUid = latest.uid;
      } catch {
        // 次の取得時に既読更新を再試行する。
      }
    }
  } catch {
    if (
      isCurrent() &&
      requestVersion === version &&
      status.value === "loading"
    ) {
      showPageLoadError("メッセージを読み込めませんでした", {
        dialog: "contact",
      });
    }
  } finally {
    refreshing = false;
  }
}

async function send(text) {
  if (
    !isCurrent() ||
    !partner.value ||
    !partner.value.canSend ||
    status.value !== "ready" ||
    sending.value
  )
    return;

  sending.value = true;
  error.value = "";
  version++;
  try {
    const entry = await transactionMessagesApi.send(
      props.partnerUid,
      text,
      viewer,
    );
    if (!isCurrent()) return;
    if (!entry || !entry.uid) throw new Error("送信結果の応答形式が不正です。");
    messages.value = [...messages.value, toMessage(entry)];
    if (props.draft.trim() === text) emit("update:draft", "");
  } catch (failure) {
    if (isCurrent()) {
      error.value =
        (failure.status && failure.status < 500 && failure.message) ||
        "メッセージを送信できませんでした。";
    }
  } finally {
    sending.value = false;
  }
}

onMounted(() => {
  dialog.value.showModal();
  thread.value.focusHeading();
  refreshMessages();
  timer = window.setInterval(refreshMessages, 5000);
  document.addEventListener("visibilitychange", refreshMessages);
});

onBeforeUnmount(() => {
  closed = true;
  window.clearInterval(timer);
  document.removeEventListener("visibilitychange", refreshMessages);
});
</script>

<template>
  <dialog
    ref="dialog"
    class="contact-dialog overflow-hidden"
    aria-labelledby="thread-title"
    @cancel.prevent="!sending && $emit('close')"
  >
    <MessageThread
      ref="thread"
      floating
      :conversation="conversation"
      :can-send="Boolean(partner && partner.canSend)"
      :status="status"
      :sending="sending"
      :error="error"
      :draft="draft"
      @update:draft="$emit('update:draft', $event)"
      @back="$emit('close')"
      @send="send"
    />
  </dialog>
</template>

<style scoped>
.contact-dialog {
  width: min(620px, calc(100% - 32px));
  height: min(660px, calc(100dvh - 48px));
  max-width: none;
  max-height: none;
  padding: 0;
  border: 1px solid #dce7da;
  border-radius: 22px;
  background: #f1f5ef;
  box-shadow: 0 22px 72px #152c2340;
  --message-panel-background: #fbfcf9;
}

.contact-dialog::backdrop {
  background: #172b2260;
}

.contact-dialog .message-thread {
  height: 100%;
}

@media (max-width: 580px) {
  .contact-dialog {
    width: calc(100% - 16px);
    height: min(660px, calc(100dvh - 24px));
    border-radius: 16px;
  }
}
</style>
