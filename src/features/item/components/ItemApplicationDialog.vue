<script setup>
import { computed, onMounted, ref } from 'vue';
import { useStore } from 'vuex';

import { itemApplicationsApi } from '../../../api/itemApplications';

const props = defineProps({ item: { type: Object, required: true } });
const emit = defineEmits(['cancel', 'submitted']);
const store = useStore();
const expectedUid = store.state.auth.firebaseUid;
const exchange = props.item.type === 'exchange';
const dialog = ref(null);
const offers = ref([]);
const offerStatus = ref(exchange ? 'loading' : 'ready');
const offeredItemUid = ref('');
const message = ref('');
const shippingAddress = ref('');
const submitting = ref(false);
const error = ref('');
const canSubmit = computed(() => !submitting.value && (!props.item.isShipping || shippingAddress.value.trim()) && (!exchange || (
  offerStatus.value === 'ready' && offers.value.some(({ uid }) => uid === offeredItemUid.value)
)));

async function loadOffers() {
  offerStatus.value = 'loading';
  try {
    offers.value = await itemApplicationsApi.listOffers(expectedUid);
    offerStatus.value = 'ready';
  } catch {
    offerStatus.value = 'error';
  }
}

async function submit() {
  if (!canSubmit.value) return;
  error.value = '';
  submitting.value = true;
  try {
    await itemApplicationsApi.apply(props.item.id, {
      offeredItemUid: exchange ? offeredItemUid.value : null,
      message: message.value.trim() || null,
      shippingAddress: props.item.isShipping ? shippingAddress.value.trim() : null,
    }, expectedUid);
    emit('submitted', false);
  } catch (failure) {
    if (failure.type === 'ITEM_APPLICATION_ALREADY_EXISTS') {
      emit('submitted', true);
    } else {
      error.value = failure.status && failure.status < 500
        ? failure.message : '申し込み結果を確認できませんでした。時間をおいて再度お試しください。';
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  dialog.value.showModal();
  if (exchange) loadOffers();
});
</script>

<template>
  <dialog ref="dialog" class="application-dialog" aria-labelledby="application-title"
          @cancel.prevent="!submitting && $emit('cancel')">
    <h2 id="application-title">{{ exchange ? '交換を申し込む' : '譲渡を申し込む' }}</h2>
    <p class="item-name">{{ item.name }}</p>

    <form @submit.prevent="submit">
      <template v-if="exchange">
        <label for="application-offer">交換に出すアイテム</label>
        <p v-if="offerStatus === 'loading'" role="status">公開中の出品を読み込み中…</p>
        <p v-else-if="offerStatus === 'error'" role="alert">
          出品を読み込めませんでした。
          <button type="button" @click="loadOffers">再読み込み</button>
        </p>
        <p v-else-if="!offers.length">
          交換に出せるアイテムがありません。
          <RouterLink :to="{ name: 'item-publish' }">アイテムを出品する</RouterLink>
        </p>
        <select v-else id="application-offer" v-model="offeredItemUid" required :disabled="submitting">
          <option value="" disabled>アイテムを選択</option>
          <option v-for="offer in offers" :key="offer.uid" :value="offer.uid">{{ offer.title }}</option>
        </select>
      </template>

      <template v-if="item.isShipping">
        <label for="application-shipping-address">配送先の住所</label>
        <textarea id="application-shipping-address" v-model="shippingAddress" rows="3" maxlength="512"
                  required :disabled="submitting" aria-describedby="shipping-address-help"
                  placeholder="郵便番号、都道府県、市区町村、番地、建物名・部屋番号"/>
        <p id="shipping-address-help">申請が承認された後に、出品者に共有されます。</p>
      </template>

      <label for="application-message">出品者へのメッセージ（任意）</label>
      <textarea id="application-message" v-model="message" rows="4" maxlength="500"
                :disabled="submitting" placeholder="アイテムについて伝えたいことがあれば入力してください。"/>
      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <div class="dialog-actions">
        <button type="button" :disabled="submitting" @click="$emit('cancel')">キャンセル</button>
        <button class="submit" type="submit" :disabled="!canSubmit">{{ submitting ? '送信中…' : '申し込む' }}</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.application-dialog {
  width: min(calc(100% - 32px), 440px);
  max-height: calc(100dvh - 32px);
  padding: 24px;
  border: 0;
  border-radius: 16px;
  color: var(--reloop-ink);
}

.application-dialog::backdrop {
  background: #1b332580;
}

h2 {
  margin: 0;
  font-size: 1.25rem;
}

.item-name {
  margin: 8px 0 20px;
  color: var(--reloop-muted);
  overflow-wrap: anywhere;
}

form {
  display: grid;
  gap: 10px;
}

form p {
  margin: 0 0 5px;
  font-size: .9rem;
}

label {
  font-weight: 650;
}

select,
textarea {
  width: 100%;
  min-height: 42px;
  padding: 9px 12px;
  border: 1px solid #d7e1d4;
  border-radius: 9px;
  background: #fff;
  color: inherit;
  font: inherit;
}

textarea {
  resize: vertical;
}

.error {
  color: #983e39;
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}

.dialog-actions button {
  min-height: 42px;
  padding: 8px 14px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--reloop-green);
  font-weight: 650;
}

.dialog-actions .submit {
  background: var(--reloop-green);
  color: #fff;
}

.dialog-actions button:disabled {
  opacity: .55;
}
</style>
