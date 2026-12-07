<script setup>
/**
 * アイテム画像の表示
 */
import defaultPhoto from "../../../assets/images/sample-items.jpg";
import additionalPhoto from "../../../assets/images/sample-items-additional.jpg";
import thirdPhoto from "../../../assets/images/sample-items-third.jpg";
import backpackPhoto from "../../../assets/images/sample-backpack.webp";
import mugPhoto from "../../../assets/images/sample-mug.webp";

defineProps({
  item: { type: Object, required: true },
  alt: { type: String, default: "" },
});

const photos = {
  additional: additionalPhoto,
  third: thirdPhoto,
  backpack: backpackPhoto,
  mug: mugPhoto,
};
</script>

<template>
  <img
    v-if="item.imageUrl"
    class="item-photo uploaded-photo d-block"
    :src="item.imageUrl"
    :alt="alt"
  />
  <div
    v-else-if="item.position"
    class="item-photo"
    :class="{
      'single-photo': item.photoSet === 'backpack' || item.photoSet === 'mug',
    }"
    :style="{
      backgroundImage: 'url(' + (photos[item.photoSet] || defaultPhoto) + ')',
      backgroundPosition: item.position,
    }"
    :role="alt ? 'img' : undefined"
    :aria-label="alt || undefined"
    :aria-hidden="alt ? undefined : true"
  />
  <span
    v-else
    class="item-photo no-photo d-grid"
    :role="alt ? 'img' : undefined"
    :aria-label="alt || undefined"
    >画像なし</span
  >
</template>

<style scoped>
.item-photo {
  width: 100%;
  aspect-ratio: 1;
  background-size: 300% 200%;
  background-repeat: no-repeat;
}
.no-photo {
  place-items: center;
  background: #eef3ed;
  color: var(--reloop-muted);
  font-size: 0.8rem;
}

.uploaded-photo {
  object-fit: cover;
}

.single-photo {
  background-size: cover;
}
</style>
