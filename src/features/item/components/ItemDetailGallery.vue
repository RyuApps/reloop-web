<script setup>
import { computed, ref, watch } from 'vue';

import ItemPhoto from './ItemPhoto.vue';

const props = defineProps({ item: { type: Object, required: true } });

const previewViews = [
  { label: '全体', scale: 1, origin: 'center' },
  { label: '中央の拡大', scale: 1.5, origin: 'center' },
  { label: '上部の拡大', scale: 1.65, origin: 'center 20%' },
  { label: '下部の拡大', scale: 1.65, origin: 'center 80%' },
  { label: '左側の拡大', scale: 1.55, origin: '24% center' },
  { label: '右側の拡大', scale: 1.55, origin: '76% center' },
];
const views = computed(() => {
  if (!Array.isArray(props.item.images)) return previewViews;
  if (!props.item.images.length) return [{ label: '画像なし', photo: {}, scale: 1, origin: 'center' }];
  return props.item.images.map(({ url }, index) => ({
    label: `${index + 1}枚目`, photo: { imageUrl: url }, scale: 1, origin: 'center',
  }));
});
const selectedIndex = ref(0);
watch(() => props.item.id, () => { selectedIndex.value = 0; });
const selectedView = computed(() => views.value[selectedIndex.value] || views.value[0]);

function step(delta) {
  selectedIndex.value = (selectedIndex.value + delta + views.value.length) % views.value.length;
}

function cropStyle({ scale, origin }) {
  return {
    transform: `scale(${scale})`,
    transformOrigin: origin,
  };
}
</script>

<template>
  <figure class="detail-gallery" :class="{ 'single-image': views.length === 1 }">
    <div v-if="views.length > 1" class="gallery-thumbnails" role="group" aria-label="写真の表示切り替え">
      <button
        v-for="(view, index) in views"
        :key="view.label"
        type="button"
        :aria-label="view.label"
        :aria-pressed="selectedIndex === index"
        @click="selectedIndex = index"
      >
        <span class="thumbnail-crop">
          <ItemPhoto :item="view.photo || item" :style="cropStyle(view)"/>
        </span>
      </button>
    </div>
    <div class="gallery-main">
      <div class="gallery-stage">
        <ItemPhoto :item="selectedView.photo || item" :alt="item.name + 'の写真（' + selectedView.label + '）'" :style="cropStyle(selectedView)"/>
        <button v-if="views.length > 1" class="gallery-arrow previous" type="button" aria-label="前の写真" @click="step(-1)">
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m12 5-5 5 5 5"/>
          </svg>
        </button>
        <button v-if="views.length > 1" class="gallery-arrow next" type="button" aria-label="次の写真" @click="step(1)">
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m8 5 5 5-5 5"/>
          </svg>
        </button>
        <div v-if="views.length > 1" class="gallery-pagination" role="group" aria-label="写真のページ">
          <button
            v-for="(view, index) in views"
            :key="view.label"
            type="button"
            :aria-label="(index + 1) + '枚目：' + view.label"
            :aria-pressed="selectedIndex === index"
            @click="selectedIndex = index"
          />
        </div>
      </div>
    </div>
  </figure>
</template>

<style scoped>
.detail-gallery {
  display: grid;
  grid-template-columns: clamp(36px, 4.4vw, 54px) minmax(0, 1fr);
  align-items: center;
  gap: clamp(7px, 1vw, 12px);
  min-width: 0;
  margin: 0;
  padding: clamp(8px, 1vw, 12px);
  border-radius: 16px;
  background: #fff;
}

.detail-gallery.single-image {
  grid-template-columns: minmax(0, 1fr);
}

.gallery-main {
  width: min(100%, 480px);
  min-width: 0;
  justify-self: center;
}

.gallery-stage {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
}

.gallery-arrow {
  position: absolute;
  top: 50%;
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #fffffff0;
  color: var(--reloop-green);
  box-shadow: 0 2px 8px #1b332526;
  transform: translateY(-50%);
}

.gallery-arrow:hover {
  background: #fff;
}

.gallery-arrow:focus-visible {
  outline-offset: 1px;
}

.previous {
  inset-inline-start: 9px;
}

.next {
  inset-inline-end: 9px;
}

.gallery-pagination {
  position: absolute;
  bottom: 8px;
  left: 50%;
  display: flex;
  gap: 1px;
  padding: 2px 4px;
  transform: translateX(-50%);
}

.gallery-pagination button {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
}

.gallery-pagination button::before {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffffff85;
  box-shadow: 0 0 2px #20332880;
  content: '';
}

.gallery-pagination button[aria-pressed='true']::before {
  background: #fff;
}

.gallery-thumbnails {
  position: relative;
  inset-inline-start: 18px;
  display: grid;
  gap: clamp(3px, .6vw, 7px);
}

.gallery-thumbnails button {
  display: block;
  width: 100%;
  min-width: 0;
  padding: 2px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: #fff9;
}

.gallery-thumbnails button:hover,
.gallery-thumbnails button[aria-pressed='true'] {
  border-color: var(--reloop-green);
}

.thumbnail-crop {
  display: block;
  overflow: hidden;
  border-radius: 5px;
}
</style>
