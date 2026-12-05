<script setup>
import { onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps({ modelValue: { type: Array, required: true } });
const emit = defineEmits(['update:modelValue']);
const maxImages = 6;
const maxBytes = 5 * 1024 * 1024;
const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
const urls = new Map();
const notice = ref('');

const previews = ref([]);

watch(() => props.modelValue, (files) => {
  for (const [file, url] of urls) {
    if (!files.includes(file)) {
      URL.revokeObjectURL(url);
      urls.delete(file);
    }
  }
  previews.value = files.map((file) => {
    if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
    return { url: urls.get(file) };
  });
}, { immediate: true });

function addImages(event) {
  const files = [...event.target.files];
  event.target.value = '';
  const available = maxImages - props.modelValue.length;
  const valid = files.filter((file) => supportedTypes.includes(file.type) && file.size <= maxBytes);
  const messages = [];
  if (valid.length !== files.length) messages.push('JPEG・PNG・WebP の画像を1枚5MB以内で選択してください。');
  if (valid.length > available) messages.push('画像は6枚まで追加できます。');
  notice.value = messages.join(' ');
  if (available > 0 && valid.length) emit('update:modelValue', [...props.modelValue, ...valid.slice(0, available)]);
}

function removeImage(index) {
  emit('update:modelValue', props.modelValue.filter((_, position) => position !== index));
  notice.value = '';
}

function setCover(index) {
  const files = [...props.modelValue];
  const [cover] = files.splice(index, 1);
  emit('update:modelValue', [cover, ...files]);
}

onBeforeUnmount(() => {
  urls.forEach((url) => URL.revokeObjectURL(url));
});
</script>

<template>
  <section class="images" aria-labelledby="listing-images">
    <div class="image-heading">
      <h2 id="listing-images">商品画像</h2>
      <span>{{ modelValue.length }} / {{ maxImages }}</span>
    </div>
    <p class="image-help">1〜6枚。JPEG・PNG・WebP、1枚5MBまで。</p>

    <div class="image-grid">
      <div v-for="(preview, index) in previews" :key="preview.url" class="image-tile">
        <img :src="preview.url" :alt="'商品画像 ' + (index + 1)">
        <button type="button" class="remove-image" :aria-label="'画像 ' + (index + 1) + ' を削除'" @click="removeImage(index)">×</button>
        <span v-if="index === 0" class="cover-label">メイン画像</span>
        <button v-else type="button" class="cover-label" @click="setCover(index)">メインにする</button>
      </div>
      <label v-if="modelValue.length < maxImages" class="upload-tile">
        <input class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" multiple @change="addImages">
        <span class="upload-plus" aria-hidden="true">＋</span>
        画像を追加
      </label>
    </div>
    <p v-if="notice" class="image-error" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.image-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

h2 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}

.image-heading span,
.image-help {
  color: var(--reloop-muted);
  font-size: .83rem;
}

.image-help {
  margin: 5px 0 14px;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 112px), 1fr));
  gap: 10px;
}

.image-tile,
.upload-tile {
  position: relative;
  overflow: hidden;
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
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 3px;
  border: 1px dashed #a7bba8;
  color: var(--reloop-green);
  font-size: .82rem;
  cursor: pointer;
}

.upload-tile:hover,
.upload-tile:focus-within {
  border-color: var(--reloop-green);
  background: #eaf3e7;
}

.upload-plus {
  font-size: 1.4rem;
}

.remove-image,
.cover-label {
  position: absolute;
  padding: 3px 7px;
  border: 0;
  border-radius: 6px;
  background: #fff;
  color: var(--reloop-ink);
  font-size: .68rem;
}

.remove-image {
  top: 5px;
  right: 5px;
  min-width: 27px;
  min-height: 27px;
  font-size: .92rem;
}

.cover-label {
  bottom: 5px;
  left: 5px;
}

.image-error {
  margin: 10px 0 0;
  color: #a33735;
  font-size: .83rem;
}
</style>
