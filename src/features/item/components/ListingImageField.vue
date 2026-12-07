<script setup>
/**
 * 出品画像の入力欄
 */
import { ref } from "vue";
import FieldRequirement from "../../../components/FieldRequirement.vue";

import { useListingImagePreviews } from "../useListingImagePreviews";

const props = defineProps({
  modelValue: { type: Array, required: true },
  validationError: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue"]);
const maxImages = 6;
const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
const notice = ref("");
const previews = useListingImagePreviews(() => props.modelValue);

function addImages(event) {
  const files = [...event.target.files];
  event.target.value = "";
  const available = maxImages - props.modelValue.length;
  const valid = files.filter(
    (file) => supportedTypes.includes(file.type) && file.size > 0,
  );
  const messages = [];
  if (valid.length !== files.length)
    messages.push("JPEG、PNG、WebP 形式の画像を選択してください。");
  if (valid.length > available) messages.push("画像は6枚まで追加できます。");
  notice.value = messages.join(" ");
  if (available > 0 && valid.length)
    emit("update:modelValue", [
      ...props.modelValue,
      ...valid.slice(0, available),
    ]);
}

function removeImage(index) {
  emit(
    "update:modelValue",
    props.modelValue.filter((_, position) => position !== index),
  );
  notice.value = "";
}

function setCover(index) {
  const files = [...props.modelValue];
  const [cover] = files.splice(index, 1);
  emit("update:modelValue", [cover, ...files]);
}
</script>

<template>
  <section aria-labelledby="listing-images">
    <div
      class="image-heading d-flex align-items-center justify-content-between"
    >
      <h2 id="listing-images">
        <span class="field-label-with-requirement"
          >商品画像<FieldRequirement />
        </span>
      </h2>
      <span>{{ modelValue.length }} / {{ maxImages }}</span>
    </div>
    <p class="image-help">JPEG、PNG、WebP 形式の画像を1〜6枚追加できます。</p>

    <div class="image-grid d-grid">
      <div
        v-for="(preview, index) in previews"
        :key="preview.url"
        class="image-tile position-relative overflow-hidden"
      >
        <img :src="preview.url" :alt="'商品画像 ' + (index + 1)" />
        <button
          type="button"
          class="remove-image position-absolute border-0 d-grid"
          :aria-label="'画像 ' + (index + 1) + ' を削除'"
          @click="removeImage(index)"
        >
          ×
        </button>
        <span v-if="index === 0" class="cover-label position-absolute border-0"
          >メイン画像</span
        >
        <button
          v-else
          type="button"
          class="cover-label position-absolute border-0"
          @click="setCover(index)"
        >
          メインにする
        </button>
      </div>
      <label
        v-if="modelValue.length < maxImages"
        class="upload-tile position-relative overflow-hidden d-flex align-items-center justify-content-center flex-column"
      >
        <input
          id="listing-images-input"
          class="visually-hidden"
          type="file"
          :aria-invalid="validationError ? true : undefined"
          :aria-describedby="
            validationError ? 'listing-images-error' : undefined
          "
          accept="image/jpeg,image/png,image/webp"
          multiple
          @change="addImages"
        />
        <span class="upload-plus" aria-hidden="true">＋</span>
        画像を追加
      </label>
    </div>
    <p
      v-if="validationError"
      id="listing-images-error"
      class="listing-field-error"
      role="alert"
    >
      {{ validationError }}
    </p>
    <p v-if="notice" class="image-error" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.image-heading {
  gap: 12px;
}

h2 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}

.image-heading > span,
.image-help {
  color: var(--reloop-muted);
  font-size: 0.83rem;
}

.image-help {
  margin: 5px 0 14px;
}

.image-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 112px), 1fr));
  gap: 10px;
}

.image-tile,
.upload-tile {
  aspect-ratio: 1;
  border-radius: 12px;
  background: #f3f7f1;
}

.image-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-tile {
  gap: 3px;
  border: 1px dashed #a7bba8;
  color: var(--reloop-green);
  font-size: 0.82rem;
  cursor: pointer;
}

.upload-tile:focus-within {
  border-color: var(--reloop-green);
  background: #eaf3e7;
}

.upload-plus {
  font-size: 1.4rem;
}

.remove-image,
.cover-label {
  padding: 3px 7px;
  border-radius: 6px;
  background: rgb(255 255 255 / 68%);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  color: var(--reloop-ink);
  font-size: 0.68rem;
}

.remove-image {
  top: 5px;
  right: 5px;
  width: 24px;
  height: 24px;
  place-items: center;
  padding: 0;
  font-size: 0.88rem;
  line-height: 1;
}

.cover-label {
  bottom: 5px;
  left: 5px;
}

.image-error {
  margin: 10px 0 0;
  color: #a33735;
  font-size: 0.83rem;
}
</style>
