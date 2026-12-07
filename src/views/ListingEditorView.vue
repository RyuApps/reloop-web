<script setup>
/**
 * 出品・編集画面
 */
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useStore } from "vuex";
import LoadingButtonContent from "../components/LoadingButtonContent.vue";

import { itemsApi } from "../api/items";
import FieldRequirement from "../components/FieldRequirement.vue";
import FilterDropdown from "../components/FilterDropdown.vue";
import ListingHandoverField from "../features/item/components/ListingHandoverField.vue";
import ListingImageField from "../features/item/components/ListingImageField.vue";
import ListingSuccessPanel from "../features/item/components/ListingSuccessPanel.vue";
import {
  createListingHandover,
  normalizeListingHandover,
  shippingFeeOptions,
  validateListingHandover,
} from "../features/item/listingHandover";
import ListingCategoryStatus from "../features/item/components/ListingCategoryStatus.vue";
import {
  listingConditions,
  listingTypes,
} from "../features/item/listingOptions";
import { prepareListingImage } from "../features/item/prepareListingImage";
import { useListingImagePreviews } from "../features/item/useListingImagePreviews";
import { useListingCategories } from "../features/item/useListingCategories";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const route = useRoute();
const store = useStore();
const isEditing = computed(() => route.name === "item-edit");
function createForm(listing) {
  return {
    name: "",
    condition: "",
    description: "",
    type: "gift",
    exchangePreference: "",
    ...listing,
    category: listing ? listing.category : "",
    images: listing ? [...listing.images] : [],
    handover: createListingHandover(listing),
  };
}

const form = reactive(createForm());
watch(
  () => form.type,
  (type) => {
    if (
      !shippingFeeOptions(type).some(
        ({ id }) => id === form.handover.shippingFee,
      )
    ) {
      form.handover.shippingFee = "";
    }
  },
);
const { categories, categoryStatus } = useListingCategories();
watch(
  categoryStatus,
  (status) => {
    if (status === "error")
      showPageLoadError("カテゴリーを読み込めませんでした");
  },
  { immediate: true },
);
watch(
  categories,
  (options) => {
    const previous = options.find(({ label }) => label === form.category);
    if (previous && !options.some(({ id }) => id === form.category))
      form.category = previous.id;
  },
  { immediate: true },
);

const editReady = ref(false);
const editUpdatedAt = ref(null);
const editListingTitle = ref("");
const loadingEdit = ref(false);
const editError = ref("");
const editConflict = ref(false);
const savedEdit = ref(false);
const withdrawn = ref(false);
const withdrawDialog = ref(null);
const withdrawing = ref(false);
const withdrawError = ref("");
let editorVersion = 0;
const publishedItem = ref(null);
const publishedPreviews = useListingImagePreviews(() =>
  publishedItem.value ? publishedItem.value.images : [],
);
const saving = ref(false);
const saveError = ref("");
const fieldErrors = ref({});
const feedback = ref(null);
const publishSuccessPanel = ref(null);
const pageHeading = ref(null);
const title = computed(() =>
  isEditing.value ? "出品内容を編集" : "アイテムを出品",
);

async function continueListing() {
  Object.assign(form, createForm());
  saveError.value = "";
  fieldErrors.value = {};
  publishedItem.value = null;
  savedEdit.value = false;
  await nextTick();
  if (pageHeading.value) pageHeading.value.focus();
}

async function loadEditor() {
  const version = ++editorVersion;
  const expectedUid = store.state.auth.firebaseUid;
  Object.assign(form, createForm());
  saveError.value = "";
  fieldErrors.value = {};
  editReady.value = false;
  editUpdatedAt.value = null;
  editListingTitle.value = "";
  editError.value = "";
  editConflict.value = false;
  savedEdit.value = false;
  withdrawn.value = false;
  withdrawError.value = "";
  withdrawing.value = false;
  if (withdrawDialog.value && withdrawDialog.value.open)
    withdrawDialog.value.close();
  publishedItem.value = null;
  saving.value = false;
  loadingEdit.value = isEditing.value;
  if (!isEditing.value) return;
  if (!expectedUid) {
    loadingEdit.value = false;
    return;
  }

  try {
    const item = await itemsApi.getEditable(route.params.id, expectedUid);
    if (
      version !== editorVersion ||
      expectedUid !== store.state.auth.firebaseUid
    )
      return;
    Object.assign(
      form,
      createForm({
        name: item.title,
        category: item.category,
        condition: item.condition,
        description: item.description,
        type: item.tradeType,
        exchangePreference: item.exchangePreference || "",
        images: item.images,
        handover: {
          method: item.handoverMethod,
          prefecture: item.prefecture,
          municipality: item.municipality,
          note: item.handoverDetails,
          shippingFee: item.shippingFee,
        },
      }),
    );
    editUpdatedAt.value = item.updatedAt;
    editListingTitle.value = item.title;
    editReady.value = true;
  } catch (error) {
    if (version !== editorVersion) return;
    if (error.status === 404)
      editError.value = "編集する出品が見つかりません。";
    else showPageLoadError("出品内容を読み込めませんでした");
  } finally {
    if (version === editorVersion) loadingEdit.value = false;
  }
}

watch(
  [() => route.name, () => route.params.id, () => store.state.auth.firebaseUid],
  loadEditor,
  { immediate: true },
);
onBeforeUnmount(() => {
  editorVersion++;
});

function openWithdrawDialog() {
  if (!editReady.value || saving.value || withdrawing.value) return;

  withdrawError.value = "";
  withdrawDialog.value.showModal();
}

async function confirmWithdrawal() {
  if (withdrawing.value || !editReady.value) return;

  const version = editorVersion;
  const expectedUid = store.state.auth.firebaseUid;
  withdrawing.value = true;
  withdrawError.value = "";
  try {
    await itemsApi.withdraw(route.params.id, expectedUid);
    if (
      version !== editorVersion ||
      expectedUid !== store.state.auth.firebaseUid
    )
      return;

    withdrawDialog.value.close();
    withdrawn.value = true;
    await nextTick();
    if (feedback.value) feedback.value.focus();
  } catch (error) {
    if (
      version === editorVersion &&
      expectedUid === store.state.auth.firebaseUid
    ) {
      withdrawError.value =
        (error.type && error.message) ||
        "出品を取り消せませんでした。再度お試しください。";
    }
  } finally {
    if (version === editorVersion) withdrawing.value = false;
  }
}

function validateListing() {
  const errors = {};
  if (!form.images.length)
    errors["listing-images-input"] = "商品画像を1枚以上追加してください。";
  if (!form.name.trim())
    errors["listing-name"] = "アイテム名を入力してください。";
  if (!categories.value.some(({ id }) => id === form.category)) {
    errors["listing-category"] = "カテゴリーを選択してください。";
  }
  if (!listingConditions.some(({ id }) => id === form.condition)) {
    errors["listing-condition"] = "アイテムの状態を選択してください。";
  }
  if (!form.description.trim())
    errors["listing-description"] = "アイテムの説明を入力してください。";
  return { ...errors, ...validateListingHandover(form.handover, form.type) };
}

function clearFieldError(field) {
  delete fieldErrors.value[field];
}

function updateHandover(handover) {
  form.handover = handover;
  const activeErrors = validateListingHandover(handover, form.type);
  for (const field of [
    "listing-handover-method",
    "listing-prefecture",
    "listing-municipality",
    "listing-shipping-fee",
  ]) {
    if (!activeErrors[field]) clearFieldError(field);
  }
}

async function saveListing() {
  if (
    saving.value ||
    withdrawing.value ||
    editConflict.value ||
    (isEditing.value && !editReady.value)
  )
    return;
  saveError.value = "";
  fieldErrors.value = validateListing();
  const [firstErrorField] = Object.keys(fieldErrors.value);
  if (firstErrorField) {
    await nextTick();
    const input = document.getElementById(firstErrorField);
    if (input) input.focus();
    return;
  }

  const version = editorVersion;
  const expectedUid = store.state.auth.firebaseUid;
  const editing = isEditing.value;
  const listingUid = route.params.id;
  const updatedAt = editUpdatedAt.value;
  const files = [...form.images];
  const handover = normalizeListingHandover(form.handover);
  const listing = {
    title: form.name.trim(),
    category: form.category,
    condition: form.condition,
    description: form.description.trim(),
    tradeType: form.type,
    exchangePreference:
      form.type === "exchange" ? form.exchangePreference.trim() : "",
    handoverMethod: handover.method,
    prefecture: handover.prefecture,
    municipality: handover.municipality,
    handoverDetails: handover.note,
    shippingFee: handover.shippingFee,
  };

  saving.value = true;
  try {
    const images = [];
    const imageOrder = [];
    for (const file of files) {
      if (file instanceof Blob) {
        images.push(await prepareListingImage(file));
        imageOrder.push("new");
      } else {
        imageOrder.push(file.uid);
      }
    }
    if (
      version !== editorVersion ||
      expectedUid !== store.state.auth.firebaseUid
    )
      return;
    if (editing) {
      await itemsApi.update(
        listingUid,
        { listing, updatedAt, imageOrder },
        images,
        expectedUid,
      );
      if (version === editorVersion) savedEdit.value = true;
    } else {
      await itemsApi.publish(listing, images, expectedUid);
      if (version === editorVersion)
        publishedItem.value = {
          title: listing.title,
          images: images.slice(0, 2),
        };
    }
  } catch (error) {
    if (version === editorVersion) {
      editConflict.value = error.type === "ITEM_LISTING_EDIT_CONFLICT";
      saveError.value = editConflict.value
        ? "別の画面で出品内容が更新されました。入力内容を控えてから、出品一覧で編集画面を開き直してください。"
        : (error.type && error.message) ||
          "出品内容を保存できませんでした。再度お試しください。";
    }
  } finally {
    if (version === editorVersion) saving.value = false;
  }

  await nextTick();
  if (publishSuccessPanel.value) publishSuccessPanel.value.focusHeading();
  else if (feedback.value) feedback.value.focus();
}
</script>

<template>
  <div
    class="listing-editor mx-auto"
    :class="{
      'listing-editor--complete d-grid align-content-center': publishedItem,
    }"
  >
    <header
      v-if="!publishedItem"
      class="editor-header d-flex flex-wrap align-items-center justify-content-between"
    >
      <h1 class="m-0" ref="pageHeading" tabindex="-1">{{ title }}</h1>
      <div
        v-if="!isEditing"
        class="editor-actions d-flex justify-content-end ms-auto"
      >
        <RouterLink
          class="cancel-link btn d-inline-flex align-items-center justify-content-center border-0"
          :to="{ name: 'my-listings' }"
          >キャンセル</RouterLink
        >
        <button
          class="save-button btn d-inline-flex align-items-center justify-content-center border-0"
          type="submit"
          form="listing-editor-form"
          :disabled="saving || editConflict"
          :aria-busy="saving"
        >
          <LoadingButtonContent :loading="saving"
            >出品する</LoadingButtonContent
          >
        </button>
      </div>
    </header>

    <template v-if="isEditing && loadingEdit">
      <span class="visually-hidden" role="status">出品内容を読み込み中…</span>
      <div class="editor-form editor-skeleton d-grid" aria-hidden="true">
        <div class="editor-card bg-white">
          <div
            class="skeleton-image-heading d-flex align-items-center justify-content-between"
          >
            <span class="skeleton-heading" />
            <span class="skeleton-count" />
          </div>
          <span class="skeleton-caption" />
          <div class="skeleton-image-grid d-grid">
            <span v-for="image in 3" :key="image" class="skeleton-image" />
          </div>
        </div>
        <div class="editor-card fields bg-white d-grid gap-3">
          <span class="skeleton-heading" />
          <div class="skeleton-field d-grid">
            <span class="skeleton-label" />
            <span class="skeleton-control" />
          </div>
          <div class="field-row d-grid align-items-start">
            <div v-for="field in 2" :key="field" class="skeleton-field d-grid">
              <span class="skeleton-label" />
              <span class="skeleton-control" />
            </div>
          </div>
          <div class="skeleton-field d-grid">
            <span class="skeleton-label" />
            <span class="skeleton-control skeleton-textarea" />
          </div>
        </div>
        <div class="editor-card fields bg-white d-grid gap-3">
          <span class="skeleton-heading" />
          <div class="skeleton-trade-options d-grid">
            <div
              v-for="option in 2"
              :key="option"
              class="skeleton-trade-option d-flex align-items-center gap-2"
            >
              <span class="skeleton-radio flex-shrink-0 rounded-circle" />
              <span class="skeleton-label" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <section v-else-if="isEditing && !editReady" class="editor-card bg-white">
      <p v-if="editError" role="status">{{ editError }}</p>
      <RouterLink
        class="cancel-link btn d-inline-flex align-items-center justify-content-center border-0"
        :to="{ name: 'my-listings' }"
        >出品したアイテムへ</RouterLink
      >
    </section>

    <ListingSuccessPanel
      v-else-if="publishedItem"
      ref="publishSuccessPanel"
      title-id="published-title"
      heading="出品が完了しました"
      message="出品ありがとうございます。"
      :item-name="publishedItem.title"
      :images="publishedPreviews"
      action-label="続けて出品する"
      @action="continueListing"
    />

    <section
      v-else-if="savedEdit || withdrawn"
      class="editor-card success-card bg-white"
      aria-labelledby="saved-title"
    >
      <h2 class="m-0 fw-bold" id="saved-title" ref="feedback" tabindex="-1">
        {{ withdrawn ? "出品を取り消しました" : "変更を保存しました" }}
      </h2>
      <p>{{ withdrawn ? editListingTitle : form.name }}</p>
      <RouterLink
        class="save-button btn d-inline-flex align-items-center justify-content-center border-0"
        :to="{ name: 'my-listings' }"
        >出品したアイテムへ</RouterLink
      >
    </section>

    <form
      v-else
      id="listing-editor-form"
      class="editor-form d-grid"
      :aria-busy="saving"
      novalidate
      @submit.prevent="saveListing"
      @input="clearFieldError($event.target.id)"
    >
      <div class="editor-card bg-white" :inert="saving ? '' : null">
        <ListingImageField
          v-model="form.images"
          :validation-error="fieldErrors['listing-images-input'] || ''"
          @update:model-value="clearFieldError('listing-images-input')"
        />
      </div>

      <section
        class="editor-card fields bg-white d-grid gap-3"
        :inert="saving ? '' : null"
        aria-labelledby="listing-information"
      >
        <h2 class="m-0 fw-bold" id="listing-information">アイテム情報</h2>
        <label class="d-grid">
          <span class="field-label-with-requirement"
            >アイテム名<FieldRequirement />
          </span>
          <input
            class="w-100 fw-normal"
            id="listing-name"
            v-model="form.name"
            :aria-invalid="fieldErrors['listing-name'] ? true : undefined"
            :aria-describedby="
              fieldErrors['listing-name'] ? 'listing-name-error' : undefined
            "
            maxlength="60"
            placeholder="例：木製の本棚"
            required
          />
          <span
            v-if="fieldErrors['listing-name']"
            id="listing-name-error"
            class="listing-field-error"
            role="alert"
            >{{ fieldErrors["listing-name"] }}</span
          >
        </label>
        <div class="field-row d-grid align-items-start">
          <FilterDropdown
            id="listing-category"
            v-model="form.category"
            @update:model-value="clearFieldError('listing-category')"
            :validation-error="fieldErrors['listing-category'] || ''"
            label="カテゴリー"
            placeholder="カテゴリーを選択"
            :options="categories"
          >
            <template #label-suffix>
              <FieldRequirement />
            </template>
          </FilterDropdown>
          <FilterDropdown
            id="listing-condition"
            v-model="form.condition"
            @update:model-value="clearFieldError('listing-condition')"
            :validation-error="fieldErrors['listing-condition'] || ''"
            label="アイテムの状態"
            placeholder="状態を選択"
            :options="listingConditions"
          >
            <template #label-suffix>
              <FieldRequirement />
            </template>
          </FilterDropdown>
        </div>
        <ListingCategoryStatus :status="categoryStatus" />
        <label class="d-grid">
          <span class="field-label-with-requirement"
            >アイテムの説明<FieldRequirement />
          </span>
          <textarea
            class="w-100 fw-normal"
            id="listing-description"
            v-model="form.description"
            :aria-invalid="
              fieldErrors['listing-description'] ? true : undefined
            "
            :aria-describedby="
              fieldErrors['listing-description']
                ? 'listing-description-error'
                : undefined
            "
            rows="4"
            maxlength="1000"
            placeholder="サイズ、使用状況、傷や汚れなどを入力"
            required
          ></textarea>
          <span
            v-if="fieldErrors['listing-description']"
            id="listing-description-error"
            class="listing-field-error"
            role="alert"
            >{{ fieldErrors["listing-description"] }}</span
          >
        </label>
      </section>

      <section
        class="editor-card fields bg-white d-grid gap-3"
        :inert="saving ? '' : null"
        aria-labelledby="listing-trade"
      >
        <h2 class="m-0 fw-bold" id="listing-trade">
          <span class="field-label-with-requirement"
            >取引方法<FieldRequirement />
          </span>
        </h2>
        <fieldset class="d-grid">
          <legend class="visually-hidden">取引方法</legend>
          <label
            v-for="option in listingTypes"
            :key="option.id"
            class="trade-option d-flex align-items-center gap-2"
            :class="{ selected: form.type === option.id }"
          >
            <input
              v-model="form.type"
              type="radio"
              name="listing-trade"
              :value="option.id"
            />
            {{ option.label }}
          </label>
        </fieldset>
        <label class="d-grid" v-if="form.type === 'exchange'">
          <span class="field-label-with-requirement"
            >交換の希望<FieldRequirement optional />
          </span>
          <textarea
            class="w-100 fw-normal"
            v-model="form.exchangePreference"
            rows="2"
            maxlength="300"
            placeholder="交換したいアイテムや条件を入力"
          ></textarea>
        </label>
      </section>

      <ListingHandoverField
        :model-value="form.handover"
        class="editor-card bg-white"
        :inert="saving ? '' : null"
        :trade-type="form.type"
        :field-errors="fieldErrors"
        @update:model-value="updateHandover"
      />

      <div
        v-if="saveError"
        ref="feedback"
        class="editor-errors"
        tabindex="-1"
        role="alert"
      >
        <p>{{ saveError }}</p>
      </div>

      <div class="editor-actions d-flex justify-content-end">
        <button
          v-if="isEditing"
          class="withdraw-link align-self-center me-auto border-0 bg-transparent"
          type="button"
          :disabled="saving || withdrawing"
          @click="openWithdrawDialog"
        >
          出品を取り消す
        </button>
        <RouterLink
          class="cancel-link btn d-inline-flex align-items-center justify-content-center border-0"
          :to="{ name: 'my-listings' }"
          >キャンセル</RouterLink
        >
        <button
          class="save-button btn d-inline-flex align-items-center justify-content-center border-0"
          type="submit"
          :disabled="saving || editConflict"
          :aria-busy="saving"
        >
          <LoadingButtonContent :loading="saving">{{
            isEditing ? "変更を保存する" : "出品する"
          }}</LoadingButtonContent>
        </button>
      </div>
    </form>

    <dialog
      ref="withdrawDialog"
      class="withdraw-dialog border-0 p-4"
      aria-labelledby="withdraw-title"
      @cancel.prevent="!withdrawing && withdrawDialog.close()"
    >
      <h2 class="m-0 fw-bold" id="withdraw-title">出品を取り消しますか？</h2>
      <p>取り消し後は、他のユーザーから閲覧・申し込みができなくなります。</p>
      <p v-if="withdrawError" class="withdraw-error" role="alert">
        {{ withdrawError }}
      </p>
      <div class="editor-actions d-flex justify-content-end">
        <button
          class="cancel-link btn d-inline-flex align-items-center justify-content-center border-0"
          type="button"
          autofocus
          :disabled="withdrawing"
          @click="withdrawDialog.close()"
        >
          戻る
        </button>
        <button
          class="save-button withdraw-confirm btn d-inline-flex align-items-center justify-content-center border-0"
          type="button"
          :disabled="withdrawing"
          @click="confirmWithdrawal"
          :aria-busy="withdrawing"
        >
          <LoadingButtonContent :loading="withdrawing"
            >取り消す</LoadingButtonContent
          >
        </button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.listing-editor {
  max-width: 860px;
}

.listing-editor--complete {
  min-height: 100%;
}

.listing-editor--complete .publish-complete {
  margin-block: 0;
}

.editor-header {
  gap: 10px 16px;
  margin-bottom: 20px;
}

h1 {
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  font-size: 1.08rem;
}

.editor-form {
  gap: 14px;
}

.editor-card {
  padding: clamp(16px, 2.4vw, 26px);
  border-radius: 16px;
}

.editor-skeleton span {
  display: block;
  border-radius: 6px;
  background: #eaf0e9;
  animation: editor-skeleton-pulse 1.6s ease-in-out infinite alternate;
}

.skeleton-image-heading {
  gap: 12px;
}

.skeleton-heading {
  width: 88px;
  height: 18px;
}

.skeleton-count {
  width: 34px;
  height: 12px;
}

.skeleton-caption {
  width: min(68%, 220px);
  height: 10px;
  margin: 9px 0 14px;
}

.skeleton-image-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 112px), 1fr));
  gap: 10px;
}

.editor-skeleton .skeleton-image {
  aspect-ratio: 1;
  border-radius: 12px;
}

.skeleton-field {
  gap: 6px;
}

.skeleton-label {
  width: 64px;
  height: 12px;
}

.editor-skeleton .skeleton-control {
  height: 46px;
  border-radius: 12px;
}

.editor-skeleton .skeleton-textarea {
  height: 110px;
}

.skeleton-trade-options {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.skeleton-trade-option {
  min-height: 46px;
  padding: 10px 12px;
  border: 1px solid #e7eee6;
  border-radius: 12px;
}

.editor-skeleton .skeleton-radio {
  width: 14px;
  height: 14px;
}

@keyframes editor-skeleton-pulse {
  to {
    opacity: 0.55;
  }
}

@media (prefers-reduced-motion: reduce) {
  .editor-skeleton span {
    animation: none;
  }
}

.fields label {
  gap: 6px;
  color: #435a4a;
  font-size: 0.85rem;
  font-weight: 650;
}

.fields input:not([type="radio"]),
.fields textarea {
  min-height: 46px;
  padding: 9px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 12px;
  color: var(--reloop-ink);
}

.fields textarea {
  resize: vertical;
}

.fields input:focus-visible,
.fields textarea:focus-visible {
  border-color: var(--reloop-green);
  outline-offset: 1px;
}

.field-row,
fieldset {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.fields .trade-option {
  padding: 10px 13px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 10px;
  cursor: pointer;
}

.trade-option.selected {
  border-color: #a9c5ac;
  background: #edf5eb;
}

.trade-option input {
  accent-color: var(--reloop-green);
}

.editor-errors {
  padding: 12px 16px;
  border-radius: 10px;
  background: #fff1ef;
  color: #a33735;
  font-size: 0.85rem;
}

.editor-errors p {
  margin: 0 0 4px;
}

.editor-actions {
  gap: 10px;
}

.save-button,
.cancel-link {
  --bs-btn-padding-y: 8px;
  --bs-btn-padding-x: 16px;
  --bs-btn-border-radius: 10px;
  --bs-btn-font-weight: 650;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-opacity: 0.55;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 44px;
}

.save-button {
  --bs-btn-color: #fff;
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-hover-bg: var(--reloop-green-hover);
}

.cancel-link {
  --bs-btn-color: var(--reloop-green);
  --bs-btn-hover-bg: #edf5eb;
}

.withdraw-link {
  padding: 6px 0;
  color: #983e39;
  font-size: 0.85rem;
}

.withdraw-link:hover:not(:disabled) {
  text-decoration: underline;
}

.withdraw-dialog {
  width: min(calc(100% - 32px), 420px);
  border-radius: 14px;
  color: var(--reloop-ink);
}

.withdraw-dialog::backdrop {
  background: #1b332580;
}

.withdraw-dialog p {
  margin: 10px 0 16px;
  color: var(--reloop-muted);
  overflow-wrap: anywhere;
}

.withdraw-dialog .cancel-link {
  background: transparent;
}

.withdraw-dialog .withdraw-error {
  color: #983e39;
}

.withdraw-dialog .withdraw-confirm {
  --bs-btn-bg: #983e39;
  --bs-btn-hover-bg: #79302d;
}

.withdraw-link:disabled {
  opacity: 0.55;
}

.success-card p {
  margin: 8px 0 12px;
  color: var(--reloop-muted);
}

@media (max-width: 480px) {
  .field-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
