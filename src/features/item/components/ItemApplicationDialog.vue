<script setup>
/**
 * 取引申請ダイアログ
 */
import { computed, onMounted, ref } from "vue";
import { useStore } from "vuex";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import FieldRequirement from "../../../components/FieldRequirement.vue";
import FilterDropdown from "../../../components/FilterDropdown.vue";
import { useFieldErrors } from "../../../composables/useFieldErrors";
import { itemApplicationsApi } from "../../../api/itemApplications";

import { usePageLoadError } from "../../../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const props = defineProps({ item: { type: Object, required: true } });
const emit = defineEmits(["cancel", "submitted"]);
const store = useStore();
const expectedUid = store.state.auth.firebaseUid;
const exchange = props.item.type === "exchange";
const dialog = ref(null);
const offers = ref([]);
const offerOptions = computed(() =>
  offers.value.map(({ uid, title }) => ({ id: uid, label: title })),
);
const offerStatus = ref(exchange ? "loading" : "ready");
const offeredItemUid = ref("");
const message = ref("");
const shippingAddress = ref("");
const submitting = ref(false);
const error = ref("");
const { fieldErrors, showFieldErrors, clearFieldError } = useFieldErrors();
const canSubmit = computed(
  () =>
    !submitting.value &&
    (!exchange || (offerStatus.value === "ready" && offers.value.length > 0)),
);

async function loadOffers() {
  offerStatus.value = "loading";
  try {
    offers.value = await itemApplicationsApi.listOffers(expectedUid);
    offerStatus.value = "ready";
  } catch {
    if (expectedUid === store.state.auth.firebaseUid)
      showPageLoadError("交換に出せるアイテムを読み込めませんでした", {
        dialog: "application",
      });
    offerStatus.value = "error";
  }
}

async function submit(event) {
  if (!canSubmit.value) return;
  error.value = "";
  const errors = {};
  if (
    exchange &&
    !offers.value.some(({ uid }) => uid === offeredItemUid.value)
  ) {
    errors.offer = "交換に出すアイテムを選択してください。";
  }
  if (props.item.isShipping && !shippingAddress.value.trim()) {
    errors.address = "配送先の住所を入力してください。";
  }
  if (showFieldErrors(errors, event.currentTarget)) return;

  submitting.value = true;
  try {
    await itemApplicationsApi.apply(
      props.item.id,
      {
        offeredItemUid: exchange ? offeredItemUid.value : null,
        message: message.value.trim() || null,
        shippingAddress: props.item.isShipping
          ? shippingAddress.value.trim()
          : null,
      },
      expectedUid,
    );
    emit("submitted");
  } catch (failure) {
    if (failure.type === "ITEM_APPLICATION_ALREADY_EXISTS") {
      emit("submitted");
    } else {
      error.value =
        failure.status && failure.status < 500
          ? failure.message
          : "申し込み結果を確認できませんでした。時間をおいて再度お試しください。";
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
  <dialog
    ref="dialog"
    class="application-dialog"
    :aria-label="exchange ? '交換を申し込む' : '譲渡を申し込む'"
    @cancel.prevent="!submitting && $emit('cancel')"
  >
    <form class="validated-form" novalidate @submit.prevent="submit">
      <template v-if="exchange">
        <span
          v-if="offerStatus !== 'ready' || !offers.length"
          class="field-label-with-requirement"
          >交換に出すアイテム<FieldRequirement />
        </span>
        <template v-if="offerStatus === 'loading'">
          <span class="visually-hidden" role="status"
            >公開中の出品を読み込み中…</span
          >
          <span class="offer-skeleton d-block" aria-hidden="true" />
        </template>
        <p v-else-if="offerStatus === 'ready' && !offers.length">
          交換に出せるアイテムがありません。
          <RouterLink :to="{ name: 'item-publish' }"
            >アイテムを出品する</RouterLink
          >
        </p>
        <FilterDropdown
          v-else-if="offerStatus === 'ready'"
          id="application-offer"
          v-model="offeredItemUid"
          label="交換に出すアイテム"
          placeholder="アイテムを選択"
          :options="offerOptions"
          :validation-error="fieldErrors.offer"
          :inert="submitting ? '' : null"
          searchable
          @update:model-value="clearFieldError('offer')"
        >
          <template #label-suffix>
            <FieldRequirement />
          </template>
        </FilterDropdown>
      </template>

      <template v-if="item.isShipping">
        <label
          for="application-shipping-address"
          class="field-label-with-requirement"
          >配送先の住所<FieldRequirement />
        </label>
        <textarea
          id="application-shipping-address"
          v-model="shippingAddress"
          rows="3"
          maxlength="512"
          required
          :disabled="submitting"
          @input="clearFieldError('address')"
          :aria-invalid="fieldErrors.address ? true : undefined"
          :aria-describedby="
            fieldErrors.address
              ? 'shipping-address-help application-address-error'
              : 'shipping-address-help'
          "
          placeholder="郵便番号、都道府県、市区町村、番地、建物名・部屋番号"
        />
        <p
          v-if="fieldErrors.address"
          id="application-address-error"
          class="form-field-error"
          role="alert"
        >
          {{ fieldErrors.address }}
        </p>
        <p id="shipping-address-help">
          申請を送信すると、配送先の住所が出品者に共有されます。
        </p>
      </template>

      <label for="application-message" class="field-label-with-requirement"
        >出品者へのメッセージ<FieldRequirement optional />
      </label>
      <textarea
        id="application-message"
        v-model="message"
        rows="4"
        maxlength="500"
        :disabled="submitting"
        placeholder="アイテムについて伝えたいことがあれば入力してください。"
      />
      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <div class="dialog-actions d-flex flex-wrap justify-content-end gap-2">
        <button
          class="btn reloop-dialog-action border-0"
          type="button"
          :disabled="submitting"
          @click="$emit('cancel')"
        >
          キャンセル
        </button>
        <button
          class="btn reloop-dialog-action reloop-dialog-action-primary border-0"
          type="submit"
          :disabled="!canSubmit"
          :aria-busy="submitting"
        >
          <LoadingButtonContent :loading="submitting"
            >申し込む</LoadingButtonContent
          >
        </button>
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

form {
  display: grid;
  gap: 10px;
}

form p:not(.form-field-error) {
  margin: 0 0 5px;
  font-size: 0.9rem;
}

#shipping-address-help {
  color: var(--reloop-placeholder);
}

label {
  font-weight: 650;
}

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

.offer-skeleton {
  min-height: 42px;
  border-radius: 9px;
  background: #e8efe7;
}

textarea {
  resize: vertical;
}

.error {
  color: #983e39;
}

.dialog-actions {
  margin-top: 8px;
}
</style>
