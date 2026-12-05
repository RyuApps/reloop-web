<script setup>
import defaultPhoto from '../../../assets/images/sample-items.jpg';
import additionalPhoto from '../../../assets/images/sample-items-additional.jpg';
import thirdPhoto from '../../../assets/images/sample-items-third.jpg';
import backpackPhoto from '../../../assets/images/sample-backpack.webp';
import mugPhoto from '../../../assets/images/sample-mug.webp';

defineProps({
  item: { type: Object, required: true },
  alt: { type: String, default: '' },
});

const photos = {
  additional: additionalPhoto,
  third: thirdPhoto,
  backpack: backpackPhoto,
  mug: mugPhoto,
};
</script>

<template>
  <div
    class="item-photo"
    :class="{ 'single-photo': item.photoSet === 'backpack' || item.photoSet === 'mug' }"
    :style="{ backgroundImage: 'url(' + (photos[item.photoSet] || defaultPhoto) + ')', backgroundPosition: item.position }"
    :role="alt ? 'img' : undefined"
    :aria-label="alt || undefined"
    :aria-hidden="alt ? undefined : true"
  />
</template>

<style scoped>
.item-photo {
  width: 100%;
  aspect-ratio: 1;
  background-size: 300% 200%;
  background-repeat: no-repeat;
}
.single-photo {
  background-size: cover;
}
</style>
