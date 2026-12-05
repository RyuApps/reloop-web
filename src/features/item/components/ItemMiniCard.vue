<script setup>
import { computed } from 'vue';

const props = defineProps({
  selected: { type: Boolean, default: false },
  item: {
    type: Object,
    required: true,
  },
});

const isExchange = computed(() => props.item.type === 'exchange');
const status = computed(() => isExchange.value ? '交換' : '無償');
</script>

<template>
  <button
    type="button"
    class="item-card"
    :class="{ 'item-card-exchange': isExchange }"
    :aria-label="item.name + '、' + status"
    :aria-pressed="selected"
  >
    <span class="item-status" aria-hidden="true">{{ status }}</span>
    <span
      class="item-photo"
      :class="item.photoSet ? 'item-photo-' + item.photoSet : null"
      :style="{ backgroundPosition: item.position }"
      aria-hidden="true"
    />
    <span class="item-name">{{ item.name }}</span>
  </button>
</template>

<style scoped>
.item-card {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 3px;
  width: 62px;
  max-width: 100%;
  padding: 4px 3px 5px;
  border: 1px solid #d5e1d5;
  border-bottom: 3px solid #43875d;
  border-radius: 10px;
  background: #fff;
  color: #203b29;
  box-shadow: 0 3px 9px #294b303b;
  font-family: inherit;
  cursor: pointer;
}

.item-card::after {
  position: absolute;
  top: calc(100% + 2px);
  left: 50%;
  border: 5px solid transparent;
  border-top-color: #43875d;
  transform: translateX(-50%);
  content: '';
}

.item-card-exchange {
  border-bottom-color: #997337;
}

.item-card-exchange::after {
  border-top-color: #997337;
}

.item-card:hover,
.item-card[aria-pressed='true'] {
  border-color: #43875d;
  box-shadow: 0 0 0 2px #edf7ee, 0 5px 14px #294b3066;
}

.item-status {
  position: absolute;
  bottom: calc(100% + 3px);
  left: 50%;
  padding: 2px 7px;
  border-radius: 99px;
  background: #e3f3e5;
  color: #245238;
  box-shadow: 0 2px 5px #294b3026;
  font-size: .62rem;
  font-weight: 750;
  line-height: 1.2;
  white-space: nowrap;
  transform: translateX(-50%);
}

.item-card-exchange .item-status {
  background: #f5e8cf;
  color: #674820;
}

.item-photo {
  width: 36px;
  aspect-ratio: 1;
  border-radius: 6px;
  background: #ecebe3 url('../../../assets/images/sample-items.jpg') no-repeat;
  background-size: 300% 200%;
}

.item-photo-additional {
  background-image: url('../../../assets/images/sample-items-additional.jpg');
}

.item-photo-third {
  background-image: url('../../../assets/images/sample-items-third.jpg');
}

.item-photo-mug {
  background-image: url('../../../assets/images/sample-mug.webp');
  background-size: cover;
}

.item-photo-backpack {
  background-image: url('../../../assets/images/sample-backpack.webp');
  background-size: cover;
}

.item-name {
  width: 100%;
  overflow: hidden;
  font-size: .59rem;
  font-weight: 750;
  line-height: 1.15;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 440px) {
  .item-card {
    width: 51px;
  }

  .item-photo {
    width: 29px;
  }
}
</style>
