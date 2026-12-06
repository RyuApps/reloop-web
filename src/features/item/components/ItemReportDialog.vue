<script setup>
import { computed, onMounted, ref } from 'vue';
import { useStore } from 'vuex';

import { reportItem } from '../../../api/itemReports';
import { metadataApi } from '../../../api/metadata';

const props = defineProps({ item: { type: Object, required: true } });
const emit = defineEmits(['close', 'reported']);
const store = useStore();
const expectedUid = store.state.auth.firebaseUid;
const dialog = ref(null);
const options = ref([]);
const reason = ref('');
const details = ref('');
const status = ref('loading');
const pending = ref(false);
const error = ref('');
const requiresDetails = computed(() => reason.value === 'other');
const canSubmit = computed(() => status.value === 'ready' && !pending.value
  && options.value.some(({ id }) => id === reason.value) && (!requiresDetails.value || Boolean(details.value.trim())));

async function loadReasons() {
  status.value = 'loading';
  try {
    const result = await metadataApi.listItemReportReasons();
    if (!Array.isArray(result) || !result.length) throw new Error('通報理由の応答形式が不正です。');
    options.value = result;
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
}

async function submit() {
  if (!canSubmit.value) return;
  pending.value = true;
  error.value = '';
  try {
    const result = await reportItem(props.item.id, {
      reason: reason.value, details: details.value.trim() || null,
    }, expectedUid);
    if (store.state.auth.firebaseUid !== expectedUid) return;
    if (!result || !result.uid) throw new Error('通報結果の応答形式が不正です。');
    dialog.value.close();
    emit('reported');
  } catch (failure) {
    error.value = (failure.status && failure.status < 500 && failure.message)
      || '通報を送信できませんでした。時間をおいて再度お試しください。';
  } finally {
    pending.value = false;
  }
}

onMounted(() => {
  dialog.value.showModal();
  loadReasons();
});
</script>

<template>
  <dialog ref="dialog" class="report-dialog" aria-labelledby="report-title"
          @cancel.prevent="!pending && $emit('close')">
    <h2 id="report-title">アイテムを通報する</h2>
    <p class="report-item">{{ item.name }}</p>

    <form @submit.prevent="submit">
      <p v-if="status === 'loading'" role="status">通報理由を読み込み中…</p>
      <div v-else-if="status === 'error'">
        <p role="alert">通報理由を読み込めませんでした。</p>
        <button type="button" @click="loadReasons">再読み込み</button>
      </div>
      <template v-else>
        <label for="report-reason">通報理由</label>
        <select id="report-reason" v-model="reason" required :disabled="pending">
          <option disabled value="">理由を選択</option>
          <option v-for="option in options" :key="option.id" :value="option.id">{{ option.label }}</option>
        </select>
        <label for="report-details">詳細{{ requiresDetails ? '（必須）' : '（任意）' }}</label>
        <textarea id="report-details" v-model="details" rows="4" maxlength="500" :required="requiresDetails"
                  :disabled="pending" placeholder="問題の内容を入力してください。"/>
      </template>

      <p v-if="error" class="report-error" role="alert">{{ error }}</p>
      <div class="report-actions">
        <button type="button" :disabled="pending" @click="$emit('close')">キャンセル</button>
        <button type="submit" class="primary" :disabled="!canSubmit">
          {{ pending ? '送信中…' : '通報する' }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.report-dialog {
  width: min(calc(100% - 32px), 440px);
  max-height: calc(100dvh - 32px);
  padding: 24px;
  border: 0;
  border-radius: 16px;
  color: var(--reloop-ink);
}

.report-dialog::backdrop {
  background: #1b332580;
}

h2 {
  margin: 0;
  font-size: 1.25rem;
}

.report-item {
  margin: 8px 0 18px;
  overflow-wrap: anywhere;
  color: var(--reloop-muted);
}

form {
  display: grid;
  gap: 10px;
}

form p {
  margin: 0;
}

label {
  font-weight: 650;
}

select,
textarea {
  width: 100%;
  min-height: 42px;
  padding: 9px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 9px;
  background: #fff;
  color: inherit;
  font: inherit;
}

textarea {
  resize: vertical;
}

.report-error {
  color: #983e39;
}

.report-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}

.report-actions button {
  min-height: 42px;
  padding: 8px 14px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--reloop-green);
  font-weight: 650;
}

.report-actions .primary {
  background: var(--reloop-green);
  color: #fff;
}

button:disabled {
  opacity: .55;
}
</style>
