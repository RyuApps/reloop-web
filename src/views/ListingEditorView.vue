<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';

import FilterDropdown from '../components/ui/FilterDropdown.vue';
import ListingHandoverField from '../features/item/components/ListingHandoverField.vue';
import ListingImageField from '../features/item/components/ListingImageField.vue';
import { createListingHandover, normalizeListingHandover, validateListingHandover } from '../features/item/listingHandover';
import ListingCategoryStatus from '../features/item/components/ListingCategoryStatus.vue';
import { listingTypes } from '../features/item/listingOptions';
import { useListingCategories } from '../features/item/useListingCategories';

const route = useRoute();
const store = useStore();
const isEditing = route.name === 'item-edit';
const existing = store.state.previewListings.find(({ id }) => id === route.params.id);
const form = reactive({
  name: '',
  condition: '',
  description: '',
  type: 'gift',
  exchangePreference: '',
  ...existing,
  category: existing ? existing.category : '',
  images: existing ? [...existing.images] : [],
  handover: createListingHandover(existing),
});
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
  ...['新品・未使用', '未使用に近い', '目立った傷や汚れなし', 'やや傷や汚れあり', '傷や汚れあり']
    .map((label) => ({ id: label, label })),
];
const savedId = ref('');
const errors = ref([]);
const feedback = ref(null);
const title = isEditing ? '出品内容を編集' : 'アイテムを出品';

async function saveListing() {
  errors.value = [];
  if (!form.images.length) errors.value.push('商品画像を1枚以上追加してください。');
  if (!form.name.trim()) errors.value.push('アイテム名を入力してください。');
  if (!categories.value.some(({ id }) => id === form.category)) errors.value.push('カテゴリーを選択してください。');
  if (!form.condition) errors.value.push('アイテムの状態を選択してください。');
  if (!form.description.trim()) errors.value.push('アイテムの説明を入力してください。');
  errors.value.push(...validateListingHandover(form.handover, form.type));

  if (!errors.value.length) {
    const handover = normalizeListingHandover(form.handover);
    const id = existing ? existing.id : String(store.state.previewListings.length + 1);
    store.commit('savePreviewListing', {
      ...form,
      id,
      images: [...form.images],
      name: form.name.trim(),
      description: form.description.trim(),
      area: [handover.prefecture, handover.municipality].filter(Boolean).join(' '),
      handover,
      exchangePreference: form.type === 'exchange' ? form.exchangePreference.trim() : '',
    });
    savedId.value = id;
  }

  await nextTick();
  feedback.value.focus();
}
</script>

<template>
  <div class="listing-editor">
    <h1>{{ title }}</h1>

    <section v-if="isEditing && !existing" class="editor-card">
      <h2>出品が見つかりません</h2>
      <RouterLink :to="{ name: 'item-publish' }">出品画面へ</RouterLink>
    </section>

    <section v-else-if="savedId" ref="feedback" class="editor-card success-card" tabindex="-1" aria-labelledby="saved-title">
      <h2 id="saved-title">{{ isEditing ? '変更を保存しました' : '出品内容を保存しました' }}</h2>
      <p>{{ form.name }}</p>
      <p>プレビュー環境で保存しました。他のユーザーには公開されません。</p>
      <RouterLink v-if="!isEditing" class="save-button" :to="{ name: 'item-edit', params: { id: savedId } }">出品内容を編集</RouterLink>
      <button v-else class="save-button" type="button" @click="savedId = ''">編集に戻る</button>
      <RouterLink class="cancel-link" :to="{ name: 'my-listings' }">出品したアイテムへ</RouterLink>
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
        <button class="save-button" type="submit">{{ isEditing ? '変更を保存する' : '出品する' }}</button>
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
