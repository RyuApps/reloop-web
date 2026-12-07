<script setup>
/**
 * アイテム通報ダイアログ
 */
import { computed, onMounted, ref } from "vue";
import { useStore } from "vuex";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import FieldRequirement from "../../../components/FieldRequirement.vue";
import { useFieldErrors } from "../../../composables/useFieldErrors";
import { reportItem } from "../../../api/itemReports";
import { metadataApi } from "../../../api/metadata";

import { usePageLoadError } from "../../../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const props = defineProps({ item: { type: Object, required: true } });
const emit = defineEmits(["close", "reported"]);
const store = useStore();
const expectedUid = store.state.auth.firebaseUid;
const dialog = ref(null);
const options = ref([]);
const reason = ref("");
const details = ref("");
const status = ref("loading");
const pending = ref(false);
const error = ref("");
const requiresDetails = computed(() => reason.value === "other");
const { fieldErrors, showFieldErrors, clearFieldError } = useFieldErrors();
const canSubmit = computed(() => status.value === "ready" && !pending.value);

async function loadReasons() {
  status.value = "loading";
  try {
    const result = await metadataApi.listItemReportReasons();
    if (!Array.isArray(result) || !result.length)
      throw new Error("通報理由の応答形式が不正です。");
    options.value = result;
    status.value = "ready";
  } catch {
    if (expectedUid === store.state.auth.firebaseUid)
      showPageLoadError("通報理由を読み込めませんでした", { dialog: "report" });
    status.value = "error";
  }
}

async function submit(event) {
  if (!canSubmit.value) return;
  error.value = "";
  const errors = {};
  if (!options.value.some(({ id }) => id === reason.value))
    errors.reason = "通報理由を選択してください。";
  if (requiresDetails.value && !details.value.trim())
    errors.details = "詳細を入力してください。";
  if (showFieldErrors(errors, event.currentTarget)) return;

  pending.value = true;
  try {
    const result = await reportItem(
      props.item.id,
      {
        reason: reason.value,
        details: details.value.trim() || null,
      },
      expectedUid,
    );
    if (store.state.auth.firebaseUid !== expectedUid) return;
    if (!result || !result.uid)
      throw new Error("通報結果の応答形式が不正です。");
    dialog.value.close();
    emit("reported");
  } catch (failure) {
    error.value =
      (failure.status && failure.status < 500 && failure.message) ||
      "通報を送信できませんでした。時間をおいて再度お試しください。";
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
  <dialog
    ref="dialog"
    class="report-dialog"
    aria-labelledby="report-title"
    @cancel.prevent="!pending && $emit('close')"
  >
    <h2 id="report-title">アイテムを通報する</h2>
    <p class="report-item">{{ item.name }}</p>

    <form class="validated-form" novalidate @submit.prevent="submit">
      <template v-if="status === 'loading'">
        <span class="visually-hidden" role="status">通報理由を読み込み中…</span>
        <div class="report-skeleton d-grid" aria-hidden="true">
          <span class="skeleton-label" />
          <span class="skeleton-select" />
          <span class="skeleton-label" />
          <span class="skeleton-textarea" />
        </div>
      </template>
      <template v-else-if="status === 'ready'">
        <label for="report-reason" class="field-label-with-requirement"
          >通報理由<FieldRequirement />
        </label>
        <select
          id="report-reason"
          v-model="reason"
          required
          :aria-invalid="fieldErrors.reason ? true : undefined"
          :aria-describedby="
            fieldErrors.reason ? 'report-reason-error' : undefined
          "
          @change="
            clearFieldError('reason');
            clearFieldError('details');
          "
          :disabled="pending"
        >
          <option disabled value="">理由を選択</option>
          <option v-for="option in options" :key="option.id" :value="option.id">
            {{ option.label }}
          </option>
        </select>
        <p
          v-if="fieldErrors.reason"
          id="report-reason-error"
          class="form-field-error"
          role="alert"
        >
          {{ fieldErrors.reason }}
        </p>
        <label for="report-details" class="field-label-with-requirement"
          >詳細<FieldRequirement :optional="!requiresDetails" />
        </label>
        <textarea
          id="report-details"
          v-model="details"
          rows="4"
          maxlength="500"
          :required="requiresDetails"
          :disabled="pending"
          placeholder="問題の内容を入力してください。"
          :aria-invalid="fieldErrors.details ? true : undefined"
          :aria-describedby="
            fieldErrors.details ? 'report-details-error' : undefined
          "
          @input="clearFieldError('details')"
        />
        <p
          v-if="fieldErrors.details"
          id="report-details-error"
          class="form-field-error"
          role="alert"
        >
          {{ fieldErrors.details }}
        </p>
      </template>

      <p v-if="error" class="report-error" role="alert">{{ error }}</p>
      <div class="report-actions d-flex flex-wrap justify-content-end gap-2">
        <button
          class="btn reloop-dialog-action border-0"
          type="button"
          :disabled="pending"
          @click="$emit('close')"
        >
          キャンセル
        </button>
        <button
          type="submit"
          class="btn reloop-dialog-action reloop-dialog-action-primary border-0"
          :disabled="!canSubmit"
          :aria-busy="pending"
        >
          <LoadingButtonContent :loading="pending"
            >通報する</LoadingButtonContent
          >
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

.report-skeleton {
  gap: 10px;
}

.report-skeleton span {
  border-radius: 9px;
  background: #e8efe7;
}

.skeleton-label {
  width: 74px;
  height: 24px;
}

.skeleton-select {
  height: 44px;
}

.skeleton-textarea {
  height: calc(6em + 20px);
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
  margin-top: 8px;
}
</style>
