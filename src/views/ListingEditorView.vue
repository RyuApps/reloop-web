<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import { itemsApi } from '../api/items';
import FilterDropdown from '../components/ui/FilterDropdown.vue';
import ListingHandoverField from '../features/item/components/ListingHandoverField.vue';
import ListingImageField from '../features/item/components/ListingImageField.vue';
import { createListingHandover, normalizeListingHandover, validateListingHandover } from '../features/item/listingHandover';
import ListingCategoryStatus from '../features/item/components/ListingCategoryStatus.vue';
import { listingTypes } from '../features/item/listingOptions';
import { prepareListingImage } from '../features/item/prepareListingImage';
import { useListingImagePreviews } from '../features/item/useListingImagePreviews';
import { useListingCategories } from '../features/item/useListingCategories';

const route = useRoute();
const store = useStore();
const isEditing = route.name === 'item-edit';
const existing = store.state.previewListings.find(({ id }) => id === route.params.id);
function createForm(listing) {
  return {
    name: '',
    condition: '',
    description: '',
    type: 'gift',
    exchangePreference: '',
    ...listing,
    category: listing ? listing.category : '',
    images: listing ? [...listing.images] : [],
    handover: createListingHandover(listing),
  };
}

const form = reactive(createForm(existing));
watch(() => form.type, (type) => {
  if (type !== 'exchange' && form.handover.shippingFee === 'both-prepaid') {
    form.handover.shippingFee = '';
  }
});
const { categories, categoryStatus, loadCategories } = useListingCategories();
watch(categories, (options) => {
  const previous = options.find(({ label }) => label === form.category);
  if (previous && !options.some(({ id }) => id === form.category)) form.category = previous.id;
}, { immediate: true });

const categoryOptions = computed(() => [{ id: '', label: 'カテゴリーを選択' }, ...categories.value]);
const conditionOptions = [
  { id: '', label: '状態を選択' },
  { id: 'new', label: '新品・未使用' },
  { id: 'like-new', label: '未使用に近い' },
  { id: 'good', label: '目立った傷や汚れなし' },
  { id: 'fair', label: 'やや傷や汚れあり' },
  { id: 'poor', label: '傷や汚れあり' },
];
const previousCondition = conditionOptions.find(({ label }) => label === form.condition);
if (previousCondition) form.condition = previousCondition.id;

const savedId = ref('');
const publishedItem = ref(null);
const publishedPreviews = useListingImagePreviews(() => publishedItem.value ? publishedItem.value.images : []);
const saving = ref(false);
const errors = ref([]);
const feedback = ref(null);
const pageHeading = ref(null);
const title = isEditing ? '出品内容を編集' : 'アイテムを出品';

async function continueListing() {
  Object.assign(form, createForm());
  errors.value = [];
  publishedItem.value = null;
  savedId.value = '';
  await nextTick();
  if (pageHeading.value) pageHeading.value.focus();
}

async function saveListing() {
  if (saving.value) return;
  errors.value = [];
  if (!form.images.length) errors.value.push('商品画像を1枚以上追加してください。');
  if (!form.name.trim()) errors.value.push('アイテム名を入力してください。');
  if (!categories.value.some(({ id }) => id === form.category)) errors.value.push('カテゴリーを選択してください。');
  if (!form.condition) errors.value.push('アイテムの状態を選択してください。');
  if (!form.description.trim()) errors.value.push('アイテムの説明を入力してください。');
  errors.value.push(...validateListingHandover(form.handover, form.type));

  if (!errors.value.length) {
    const handover = normalizeListingHandover(form.handover);
    if (isEditing) {
      store.commit('savePreviewListing', {
        ...form,
        id: existing.id,
        images: [...form.images],
        name: form.name.trim(),
        description: form.description.trim(),
        area: [handover.prefecture, handover.municipality].filter(Boolean).join(' '),
        handover,
        exchangePreference: form.type === 'exchange' ? form.exchangePreference.trim() : '',
      });
      savedId.value = existing.id;
    } else {
      const expectedUid = store.state.auth.firebaseUid;
      const files = [...form.images];
      const listing = {
        title: form.name.trim(),
        category: form.category,
        condition: form.condition,
        description: form.description.trim(),
        tradeType: form.type,
        exchangePreference: form.type === 'exchange' ? form.exchangePreference.trim() : '',
        handoverMethod: handover.method,
        prefecture: handover.prefecture,
        municipality: handover.municipality,
        handoverDetails: handover.note,
        shippingFee: handover.shippingFee,
      };

      saving.value = true;
      try {
        const images = [];
        for (const file of files) images.push(await prepareListingImage(file));
        await itemsApi.publish(listing, images, expectedUid);
        publishedItem.value = { title: listing.title, images: images.slice(0, 2) };
      } catch (error) {
        errors.value.push(error.type ? error.message : '出品できませんでした。画像を確認し、再度お試しください。');
      } finally {
        saving.value = false;
      }
    }
  }

  await nextTick();
  if (feedback.value) feedback.value.focus();
}
</script>

<template>
  <div class="listing-editor">
    <h1 v-if="!publishedItem" ref="pageHeading" tabindex="-1">{{ title }}</h1>

    <section v-if="isEditing && !existing" class="editor-card">
      <h2>出品が見つかりません</h2>
      <RouterLink :to="{ name: 'item-publish' }">出品画面へ</RouterLink>
    </section>

    <section v-else-if="publishedItem" ref="feedback" class="publish-complete" tabindex="-1" aria-labelledby="published-title">
      <div class="publish-complete__content">
        <span class="publish-complete__icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m5 12 4 4L19 6"/>
          </svg>
        </span>
        <h1 id="published-title">出品が完了しました</h1>
        <p class="publish-complete__item">出品ありがとうございます。</p>
        <button class="save-button publish-complete__action" type="button" @click="continueListing">
          続けて出品する
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6"/>
          </svg>
        </button>
      </div>
      <div class="publish-complete__photos">
        <img v-for="(photo, index) in publishedPreviews" :key="index" :src="photo.url"
          :alt="publishedItem.title + 'の画像 ' + (index + 1)">
      </div>
    </section>

    <section v-else-if="savedId" ref="feedback" class="editor-card success-card" tabindex="-1" aria-labelledby="saved-title">
      <h2 id="saved-title">変更を保存しました</h2>
      <p>{{ form.name }}</p>
      <p>プレビュー環境で保存しました。他のユーザーには公開されません。</p>
      <button class="save-button" type="button" @click="savedId = ''">編集に戻る</button>
    </section>

    <form v-else class="editor-form" novalidate @submit.prevent="saveListing">
      <div class="editor-card">
        <ListingImageField v-model="form.images"/>
      </div>

      <section class="editor-card fields" aria-labelledby="listing-information">
        <h2 id="listing-information">アイテム情報</h2>
        <label>
          アイテム名
          <input v-model="form.name" maxlength="60" placeholder="例：木製の本棚" required>
        </label>
        <div class="field-row">
          <FilterDropdown id="listing-category" v-model="form.category" label="カテゴリー" :options="categoryOptions"/>
          <FilterDropdown id="listing-condition" v-model="form.condition" label="アイテムの状態" :options="conditionOptions"/>
        </div>
        <ListingCategoryStatus :status="categoryStatus" @retry="loadCategories"/>
        <label>
          アイテムの説明
          <textarea v-model="form.description" rows="4" maxlength="1000" placeholder="サイズ、使用状況、傷や汚れなどを入力" required></textarea>
        </label>
      </section>

      <section class="editor-card fields" aria-labelledby="listing-trade">
        <h2 id="listing-trade">取引方法</h2>
        <fieldset>
          <legend class="visually-hidden">取引方法</legend>
          <label v-for="option in listingTypes" :key="option.id" class="trade-option" :class="{ selected: form.type === option.id }">
            <input v-model="form.type" type="radio" name="listing-trade" :value="option.id">
            {{ option.label }}
          </label>
        </fieldset>
        <label v-if="form.type === 'exchange'">
          交換の希望（任意）
          <textarea v-model="form.exchangePreference" rows="2" maxlength="300" placeholder="交換したいアイテムや条件を入力"></textarea>
        </label>
      </section>

      <ListingHandoverField v-model="form.handover" class="editor-card" :trade-type="form.type"/>

      <div v-if="errors.length" ref="feedback" class="editor-errors" tabindex="-1" role="alert">
        <p>入力内容を確認してください。</p>
        <ul><li v-for="error in errors" :key="error">{{ error }}</li></ul>
      </div>

      <div class="editor-actions">
        <RouterLink class="cancel-link" :to="{ name: 'my-listings' }">キャンセル</RouterLink>
        <button class="save-button" type="submit" :disabled="saving">{{ saving ? '出品中…' : isEditing ? '変更を保存する' : '出品する' }}</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.listing-editor {
  max-width: 860px;
  margin-inline: auto;
}

h1 {
  margin: 0 0 20px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

.editor-form {
  display: grid;
  gap: 14px;
}

.editor-card {
  padding: clamp(16px, 2.4vw, 26px);
  border-radius: 16px;
  background: #fff;
}

.fields {
  display: grid;
  gap: 16px;
}

.fields label {
  display: grid;
  gap: 6px;
  color: #435a4a;
  font-size: .85rem;
  font-weight: 650;
}

.fields input:not([type='radio']),
.fields textarea {
  width: 100%;
  min-height: 46px;
  padding: 9px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 12px;
  color: var(--reloop-ink);
  font-weight: 400;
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
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.fields .trade-option {
  display: flex;
  align-items: center;
  gap: 8px;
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
  font-size: .85rem;
}

.editor-errors p {
  margin: 0 0 4px;
}

.editor-errors ul {
  margin: 0;
}

.editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.save-button,
.cancel-link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding: 8px 16px;
  border: 0;
  border-radius: 10px;
  font-weight: 650;
  text-decoration: none;
}

.save-button {
  background: var(--reloop-green);
  color: #fff;
}

.save-button:hover {
  background: var(--reloop-green-hover);
  color: #fff;
}

.cancel-link {
  color: var(--reloop-green);
}

.cancel-link:hover {
  background: #edf5eb;
}

.publish-complete {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, .95fr);
  align-items: stretch;
  max-width: 790px;
  margin: clamp(16px, 5vh, 54px) auto 0;
  padding: 10px;
  border-radius: 24px;
  background: #fff;
}

.publish-complete__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
  padding: clamp(24px, 4vw, 44px);
}

.publish-complete__icon {
  display: grid;
  width: 44px;
  height: 44px;
  margin-bottom: 19px;
  place-items: center;
  border-radius: 50%;
  background: #e8f2e9;
  color: var(--reloop-green);
}

.publish-complete h1 {
  margin: 0;
  font-size: clamp(1.4rem, 2.7vw, 2rem);
  line-height: 1.35;
  letter-spacing: -.035em;
}

.publish-complete__item {
  margin: 12px 0 27px;
  color: var(--reloop-muted);
  font-size: .9rem;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.publish-complete__photos {
  position: relative;
  display: grid;
  min-height: 285px;
  overflow: hidden;
  place-items: center;
  border-radius: 16px;
  background: radial-gradient(ellipse at 75% 20%, #f3f6ee 0%, #e5eee3 55%, #dce9dc 100%);
}

.publish-complete__photos > * {
  display: block;
  width: min(67%, 230px);
  aspect-ratio: 1;
  border: 5px solid #fff;
  border-radius: 17px;
  background-color: #f3f6f2;
  box-shadow: 0 12px 22px #1b332526;
  object-fit: cover;
}

.publish-complete__photos > :first-child:not(:only-child) {
  transform: translate(-15%, -4%) rotate(-5deg);
}

.publish-complete__photos > :nth-child(2) {
  position: absolute;
  right: 8%;
  bottom: 12%;
  width: min(35%, 113px);
  border-width: 4px;
  border-radius: 12px;
  transform: rotate(8deg);
}

.publish-complete__action {
  gap: 14px;
  padding-inline: 18px;
}

@media (max-width: 580px) {
  .publish-complete {
    grid-template-columns: minmax(0, 1fr);
  }

  .publish-complete__content {
    align-items: center;
    text-align: center;
  }

  .publish-complete__photos {
    grid-row: 1;
    min-height: 235px;
  }

  .publish-complete__photos > * {
    width: min(62%, 185px);
  }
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
