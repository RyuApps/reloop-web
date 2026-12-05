<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';

const props = defineProps({ transaction: { type: Object, required: true } });
const store = useStore();
const handoverMessage = computed(() => {
  if (props.transaction.status === 'pending') return '申請が承認されたら、日時と場所を調整できます。';
  if (props.transaction.status === 'approved') return '受け渡しの予定はまだ登録されていません。';
  return '登録された受け渡しの予定はありません。';
});
const initialHandover = props.transaction.handover;
const dateTime = ref(initialHandover ? initialHandover.dateTime : '');
const place = ref(initialHandover ? initialHandover.place : '');
const handoverNotice = ref('');

function saveHandover() {
  const location = place.value.trim();
  if (!location) {
    handoverNotice.value = '受け渡し場所を入力してください。';
    return;
  }
  store.commit('transactions/saveHandover', { id: props.transaction.id, dateTime: dateTime.value, place: location });
  const saved = props.transaction.handover;
  if (saved && saved.dateTime === dateTime.value && saved.place === location) {
    handoverNotice.value = '受け渡しの予定を保存しました。';
  } else {
    handoverNotice.value = '受け渡しの予定を保存できませんでした。';
  }
}
</script>

<template>
  <section aria-labelledby="handover-title">
    <h2 id="handover-title">受け渡しの予定</h2>
    <dl v-if="transaction.handover" class="transaction-facts">
      <div><dt>日時</dt><dd><time :datetime="transaction.handover.dateTime">{{ transaction.handover.dateTime.replace('T', ' ') }}</time></dd></div>
      <div><dt>場所</dt><dd>{{ transaction.handover.place }}</dd></div>
    </dl>
    <p v-else class="handover-empty">{{ handoverMessage }}</p>
    <form v-if="transaction.status === 'approved'" class="handover-form" @submit.prevent="saveHandover">
      <label>
        日時
        <input v-model="dateTime" type="datetime-local" required>
      </label>
      <label>
        場所
        <input v-model="place" maxlength="100" placeholder="例：駅の改札前" required>
      </label>
      <button class="primary-button" type="submit">{{ transaction.handover ? '予定を更新する' : '予定を保存する' }}</button>
    </form>
    <p v-if="handoverNotice" class="notice" role="status">{{ handoverNotice }}</p>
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
