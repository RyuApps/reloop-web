<script setup>
import { computed, ref, watch } from 'vue';
import LoadingButtonContent from '../../../components/ui/LoadingButtonContent.vue';

import FieldRequirement from '../../../components/ui/FieldRequirement.vue';
import { useFieldErrors } from '../../../components/ui/useFieldErrors';

const props = defineProps({
  transaction: { type: Object, required: true },
  saving: { type: Boolean, default: false },
  editable: { type: Boolean, default: true },
  error: { type: String, default: '' },
});
const emit = defineEmits(['save']);
const handoverMessage = computed(() => {
  if (props.transaction.status === 'pending') return '申請が承認されたら、日時と場所を調整できます。';
  if (props.transaction.status === 'approved') return '受け渡しの予定はまだ登録されていません。';
  return '登録された受け渡しの予定はありません。';
});
const dateTime = ref('');
const place = ref('');
const { fieldErrors, showFieldErrors, clearFieldError, resetFieldErrors } = useFieldErrors();

watch(() => props.transaction.handover, (handover) => {
  resetFieldErrors();
  dateTime.value = handover ? handover.dateTime : '';
  place.value = handover ? handover.place : '';
}, { immediate: true });

function saveHandover(event) {
  if (props.saving) return;
  const errors = {};
  if (!dateTime.value) {
    errors.dateTime = '日時を入力してください。';
  } else if (!(Date.parse(`${dateTime.value}+09:00`) > Date.now())) {
    errors.dateTime = '現在より後の日時を入力してください。';
  }
  const meetingPlace = place.value.trim();
  if (!meetingPlace) errors.place = '場所を入力してください。';
  if (showFieldErrors(errors, event.currentTarget)) return;

  emit('save', { dateTime: dateTime.value, place: meetingPlace });
}
</script>

<template>
  <section aria-labelledby="handover-title">
    <h2 id="handover-title">受け渡しの予定</h2>
    <dl v-if="transaction.handover" class="transaction-facts">
      <div><dt>日時</dt><dd><time :datetime="transaction.handover.timestamp || transaction.handover.dateTime">{{ transaction.handover.dateLabel || transaction.handover.dateTime.replace('T', ' ') }}</time></dd></div>
      <div><dt>場所</dt><dd>{{ transaction.handover.place }}</dd></div>
    </dl>
    <p v-else class="handover-empty">{{ handoverMessage }}</p>
    <form v-if="transaction.status === 'approved' && editable" class="handover-form validated-form" novalidate @submit.prevent="saveHandover">
      <label>
        <span class="field-label-with-requirement">日時（日本時間）<FieldRequirement/></span>
        <input v-model="dateTime" type="datetime-local" :disabled="saving" required
          :aria-invalid="fieldErrors.dateTime ? true : undefined"
          :aria-describedby="fieldErrors.dateTime ? 'handover-date-error' : undefined"
          @input="clearFieldError('dateTime')">
        <span v-if="fieldErrors.dateTime" id="handover-date-error" class="form-field-error" role="alert">{{ fieldErrors.dateTime }}</span>
      </label>
      <label>
        <span class="field-label-with-requirement">場所<FieldRequirement/></span>
        <input v-model="place" maxlength="256" :disabled="saving" placeholder="例：駅の改札前" required
          :aria-invalid="fieldErrors.place ? true : undefined"
          :aria-describedby="fieldErrors.place ? 'handover-place-error' : undefined"
          @input="clearFieldError('place')">
        <span v-if="fieldErrors.place" id="handover-place-error" class="form-field-error" role="alert">{{ fieldErrors.place }}</span>
      </label>
      <button class="primary-button" type="submit" :disabled="saving" :aria-busy="saving">
        <LoadingButtonContent :loading="saving">{{ transaction.handover ? '予定を更新する' : '予定を保存する' }}</LoadingButtonContent>
      </button>
    </form>
    <p v-if="error" class="notice error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

.transaction-facts {
  display: grid;
  gap: 6px;
  margin: 12px 0 0;
}

.transaction-facts div {
  display: grid;
  grid-template-columns: minmax(6.5em, 1fr) minmax(0, 2fr);
  gap: 10px;
  font-size: .88rem;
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
  font-size: .85rem;
}

.notice {
  margin-top: 10px;
}

.error {
  color: #983e39;
}

.handover-form {
  display: grid;
  gap: 14px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
  align-items: end;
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
  font-size: .85rem;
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

.primary-button {
  min-height: 41px;
  padding: 7px 11px;
  border: 1px solid var(--reloop-green);
  border-radius: 8px;
  background: var(--reloop-green);
  color: #fff;
  font-size: .85rem;
}

.primary-button:hover {
  background: var(--reloop-green-hover);
}

@media (max-width: 480px) {
  .handover-form {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
