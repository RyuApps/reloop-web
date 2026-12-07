<script setup>
/**
 * 対面での受け渡し日程の調整
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useStore } from "vuex";

import { itemTransactionsApi } from "../../../api/itemTransactions";
import { usePageLoadError } from "../../../router/usePageLoadError";
import { handoverView } from "../itemTransactionView";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import FieldRequirement from "../../../components/FieldRequirement.vue";
import { useFieldErrors } from "../../../composables/useFieldErrors";

const props = defineProps({
  transaction: { type: Object, required: true },
  updating: { type: Boolean, default: false },
});
const emit = defineEmits(["updated", "refresh"]);
const store = useStore();
const { showPageLoadError } = usePageLoadError();
const savingMeeting = ref(false);
const saving = computed(() => savingMeeting.value || props.updating);
const meetingCandidates = ref([]);
const candidateStatus = ref("idle");
const meetingError = ref("");
const proposedCandidate = ref(null);
const meetingConfirmation = ref(null);
const showCandidates = computed(
  () =>
    props.transaction.status === "approved" &&
    !props.transaction.handover &&
    (candidateStatus.value !== "ready" || meetingCandidates.value.length > 0),
);
const editable = computed(
  () => candidateStatus.value === "ready" && !meetingCandidates.value.length,
);
let active = true;
onBeforeUnmount(() => {
  active = false;
});
const handoverMessage = computed(() => {
  if (props.transaction.status === "pending")
    return "申請が承認されたら、日時と場所を調整できます。";
  if (props.transaction.status === "approved")
    return "受け渡しの予定はまだ登録されていません。";
  return "登録された受け渡しの予定はありません。";
});
const dateTime = ref("");
const place = ref("");
const { fieldErrors, showFieldErrors, clearFieldError, resetFieldErrors } =
  useFieldErrors();

watch(
  () => props.transaction.handover,
  (handover) => {
    resetFieldErrors();
    dateTime.value = handover ? handover.dateTime : "";
    place.value = handover ? handover.place : "";
  },
  { immediate: true },
);

function saveHandover(event) {
  if (saving.value) return;
  const errors = {};
  if (!dateTime.value) {
    errors.dateTime = "日時を入力してください。";
  } else if (!(Date.parse(`${dateTime.value}+09:00`) > Date.now())) {
    errors.dateTime = "現在より後の日時を入力してください。";
  }
  const meetingPlace = place.value.trim();
  if (!meetingPlace) errors.place = "場所を入力してください。";
  if (showFieldErrors(errors, event.currentTarget)) return;

  saveMeeting({ dateTime: dateTime.value, place: meetingPlace });
}

async function saveMeeting({ dateTime, place }) {
  if (saving.value) return;
  const id = props.transaction.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () =>
    active &&
    id === props.transaction.id &&
    uid === store.state.auth.firebaseUid;
  meetingError.value = "";
  savingMeeting.value = true;

  try {
    const result = await itemTransactionsApi.saveMeeting(
      id,
      {
        meetingAt: `${dateTime}+09:00`,
        meetingPlace: place,
      },
      uid,
    );
    if (!isCurrent()) return;
    if (!result || result.uid !== id || !result.meetingAt)
      throw new Error("予定の応答形式が不正です。");
    emit("updated", result);
  } catch (error) {
    if (isCurrent()) {
      meetingError.value =
        error.type === "VALIDATION_FAILED"
          ? "これからの日時と待ち合わせ場所を入力してください。"
          : error.status && error.status < 500
          ? error.message
          : "受け渡しの予定を保存できませんでした。";
    }
  } finally {
    savingMeeting.value = false;
  }
}

async function loadMeetingCandidates() {
  const entry = props.transaction;
  const uid = store.state.auth.firebaseUid;
  meetingCandidates.value = [];
  candidateStatus.value = "idle";
  if (
    !uid ||
    entry.status !== "approved" ||
    entry.handoverMethod !== "in-person"
  )
    return;

  candidateStatus.value = "loading";
  try {
    const result = await itemTransactionsApi.listMeetingCandidates(
      entry.id,
      uid,
    );
    if (
      !active ||
      entry !== props.transaction ||
      uid !== store.state.auth.firebaseUid
    )
      return;
    if (!Array.isArray(result))
      throw new Error("候補日時の応答形式が不正です。");
    meetingCandidates.value = result.map(
      ({ uid: candidateUid, meetingAt, meetingPlace }) => ({
        ...handoverView(meetingAt, meetingPlace),
        uid: candidateUid,
      }),
    );
    candidateStatus.value = "ready";
  } catch {
    if (
      active &&
      entry === props.transaction &&
      uid === store.state.auth.firebaseUid
    ) {
      showPageLoadError("候補日時を読み込めませんでした");
      candidateStatus.value = "error";
    }
  }
}

watch(
  [() => props.transaction, () => store.state.auth.firebaseUid],
  loadMeetingCandidates,
  { immediate: true },
);

function askToSelectMeeting(candidate) {
  proposedCandidate.value = candidate;
  meetingError.value = "";
  meetingConfirmation.value.showModal();
}

async function selectMeeting() {
  const candidate = proposedCandidate.value;
  if (!candidate || saving.value) return;

  const id = props.transaction.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () =>
    active &&
    id === props.transaction.id &&
    uid === store.state.auth.firebaseUid;
  savingMeeting.value = true;
  meetingError.value = "";
  try {
    const result = await itemTransactionsApi.selectMeeting(
      id,
      candidate.uid,
      uid,
    );
    if (!isCurrent()) return;
    if (!result || result.uid !== id || !result.meetingAt)
      throw new Error("予定の応答形式が不正です。");
    meetingConfirmation.value.close();
    emit("updated", result);
  } catch (error) {
    if (!isCurrent()) return;
    if (error.type === "ITEM_TRANSACTION_MEETING_CONFIRMED") {
      meetingConfirmation.value.close();
      emit("refresh");
    } else {
      meetingError.value =
        error.status && error.status < 500
          ? error.message
          : "受け渡しの予定を確定できませんでした。";
    }
  } finally {
    savingMeeting.value = false;
  }
}
</script>

<template>
  <section
    :aria-labelledby="showCandidates ? 'meeting-candidates' : 'handover-title'"
  >
    <template v-if="showCandidates">
      <h2 id="meeting-candidates">受け渡しの候補日時</h2>
      <template
        v-if="candidateStatus === 'loading' || candidateStatus === 'idle'"
      >
        <span class="visually-hidden" role="status">候補日時を読み込み中…</span>
        <div class="candidate-loading" aria-hidden="true">
          <span
            class="candidate-placeholder candidate-place-placeholder d-block"
          />
          <ul class="candidate-times candidate-options d-grid gap-2 p-0">
            <li v-for="candidate in 2" :key="candidate">
              <span
                class="candidate-placeholder candidate-time-placeholder d-block"
              />
              <span
                v-if="transaction.direction === 'outgoing'"
                class="candidate-placeholder candidate-action-placeholder d-block"
              />
            </li>
          </ul>
        </div>
      </template>
      <template
        v-else-if="candidateStatus === 'ready' && meetingCandidates.length"
      >
        <p class="notice">待ち合わせ場所：{{ meetingCandidates[0].place }}</p>
        <template v-if="transaction.direction === 'outgoing'">
          <ul class="candidate-times candidate-options d-grid gap-2 p-0">
            <li v-for="candidate in meetingCandidates" :key="candidate.uid">
              <time :datetime="candidate.timestamp">{{
                candidate.dateLabel
              }}</time>
              <button
                class="btn primary-button"
                type="button"
                :disabled="
                  saving || Date.parse(candidate.timestamp) <= Date.now()
                "
                @click="askToSelectMeeting(candidate)"
              >
                この日時を選ぶ
              </button>
            </li>
          </ul>
          <p
            v-if="meetingError && !proposedCandidate"
            class="notice action-error"
            role="alert"
          >
            {{ meetingError }}
          </p>
        </template>
        <template v-else>
          <ul class="candidate-times">
            <li v-for="candidate in meetingCandidates" :key="candidate.uid">
              <time :datetime="candidate.timestamp">{{
                candidate.dateLabel
              }}</time>
            </li>
          </ul>
          <p class="notice">
            申請者が日時を選ぶと、受け渡しの予定が確定します。
          </p>
        </template>
      </template>
    </template>
    <template v-else>
      <h2 id="handover-title">受け渡しの予定</h2>
      <dl v-if="transaction.handover" class="transaction-facts d-grid">
        <div>
          <dt>日時</dt>
          <dd>
            <time
              :datetime="
                transaction.handover.timestamp || transaction.handover.dateTime
              "
              >{{
                transaction.handover.dateLabel ||
                transaction.handover.dateTime.replace("T", " ")
              }}</time
            >
          </dd>
        </div>
        <div>
          <dt>場所</dt>
          <dd>{{ transaction.handover.place }}</dd>
        </div>
      </dl>
      <p v-else class="handover-empty">{{ handoverMessage }}</p>
      <form
        v-if="transaction.status === 'approved' && editable"
        class="handover-form validated-form d-grid align-items-end"
        novalidate
        @submit.prevent="saveHandover"
      >
        <label>
          <span class="field-label-with-requirement"
            >日時（日本時間）<FieldRequirement />
          </span>
          <input
            v-model="dateTime"
            type="datetime-local"
            :disabled="saving"
            required
            :aria-invalid="fieldErrors.dateTime ? true : undefined"
            :aria-describedby="
              fieldErrors.dateTime ? 'handover-date-error' : undefined
            "
            @input="clearFieldError('dateTime')"
          />
          <span
            v-if="fieldErrors.dateTime"
            id="handover-date-error"
            class="form-field-error"
            role="alert"
            >{{ fieldErrors.dateTime }}</span
          >
        </label>
        <label>
          <span class="field-label-with-requirement"
            >場所<FieldRequirement />
          </span>
          <input
            v-model="place"
            maxlength="256"
            :disabled="saving"
            placeholder="例：駅の改札前"
            required
            :aria-invalid="fieldErrors.place ? true : undefined"
            :aria-describedby="
              fieldErrors.place ? 'handover-place-error' : undefined
            "
            @input="clearFieldError('place')"
          />
          <span
            v-if="fieldErrors.place"
            id="handover-place-error"
            class="form-field-error"
            role="alert"
            >{{ fieldErrors.place }}</span
          >
        </label>
        <button
          class="btn primary-button"
          type="submit"
          :disabled="saving"
          :aria-busy="saving"
        >
          <LoadingButtonContent :loading="saving">{{
            transaction.handover ? "予定を更新する" : "予定を保存する"
          }}</LoadingButtonContent>
        </button>
      </form>
      <p
        v-if="meetingError && !proposedCandidate"
        class="notice action-error"
        role="alert"
      >
        {{ meetingError }}
      </p>
    </template>

    <dialog
      ref="meetingConfirmation"
      class="confirmation border-0"
      aria-labelledby="meeting-confirmation-title"
      @cancel.prevent="!saving && meetingConfirmation.close()"
      @close="proposedCandidate = null"
    >
      <h2 id="meeting-confirmation-title">受け渡し日時を確定しますか？</h2>
      <dl v-if="proposedCandidate" class="transaction-facts d-grid">
        <div>
          <dt>日時</dt>
          <dd>
            <time :datetime="proposedCandidate.timestamp">{{
              proposedCandidate.dateLabel
            }}</time>
          </dd>
        </div>
        <div>
          <dt>待ち合わせ場所</dt>
          <dd>{{ proposedCandidate.place }}</dd>
        </div>
      </dl>
      <p v-if="meetingError" class="action-error" role="alert">
        {{ meetingError }}
      </p>
      <div class="action-row flex-wrap align-items-center justify-content-end">
        <button
          class="btn secondary-button"
          type="button"
          autofocus
          :disabled="saving"
          @click="meetingConfirmation.close()"
        >
          戻る
        </button>
        <button
          class="btn primary-button"
          type="button"
          :disabled="saving || !proposedCandidate"
          @click="selectMeeting"
          :aria-busy="saving"
        >
          <LoadingButtonContent :loading="saving"
            >受け渡し日時を確定する</LoadingButtonContent
          >
        </button>
      </div>
    </dialog>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

.transaction-facts {
  gap: 6px;
  margin: 12px 0 0;
}

.transaction-facts div {
  display: grid;
  grid-template-columns: minmax(6.5em, 1fr) minmax(0, 2fr);
  gap: 10px;
  font-size: 0.88rem;
}

dt {
  color: var(--reloop-muted);
}

dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.handover-empty,
.notice {
  margin: 6px 0 0;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.notice {
  margin-top: 10px;
}

.action-error {
  color: #983e39;
}

.handover-form {
  gap: 14px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
  margin-top: 12px;
}

.handover-form button {
  grid-column: 1 / -1;
  justify-self: start;
}

.handover-form label {
  display: grid;
  min-width: 0;
  gap: 5px;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.handover-form input {
  width: 100%;
  min-width: 0;
  min-height: 41px;
  padding: 7px 10px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-ink);
}

.primary-button,
.secondary-button {
  --bs-btn-padding-y: 7px;
  --bs-btn-padding-x: 11px;
  --bs-btn-border-radius: 8px;
  --bs-btn-font-size: 0.85rem;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-disabled-opacity: 0.55;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 41px;
}

.primary-button {
  --bs-btn-border-color: var(--reloop-green);
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-bg: var(--reloop-green-hover);
}

.candidate-loading {
  margin-top: 10px;
}

.candidate-placeholder {
  height: 14px;
  border-radius: 6px;
  background: #e8efe7;
}

.candidate-place-placeholder {
  width: min(190px, 70%);
}

.candidate-time-placeholder {
  width: min(135px, 48%);
}

.candidate-action-placeholder {
  width: 100px;
  height: 40px;
  border-radius: 8px;
}

.candidate-options {
  margin: 12px 0 0;
  list-style: none;
}

.candidate-options li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.candidate-options button:disabled {
  opacity: 0.55;
}

.secondary-button {
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-bg: #fff;
  --bs-btn-color: var(--reloop-ink);
  --bs-btn-hover-bg: #f3f6f1;
}

.confirmation {
  width: min(calc(100% - 32px), 420px);
  padding: 22px;
  border-radius: 14px;
}

.confirmation::backdrop {
  background: #1b332573;
}

.confirmation p {
  margin: 8px 0 0;
}

.confirmation button:disabled {
  opacity: 0.55;
}

.action-row {
  display: flex;
  gap: 9px;
  margin-top: 12px;
}

@media (max-width: 480px) {
  .handover-form {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
