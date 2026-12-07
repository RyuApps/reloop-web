<script setup>
/**
 * 地図上のアイテムカード
 */
import { computed } from "vue";

import ItemPhoto from "../components/ItemPhoto.vue";

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const isExchange = computed(() => props.item.type === "exchange");
const status = computed(() => (isExchange.value ? "交換" : "無償"));
</script>

<template>
  <div
    class="item-card d-grid mw-100"
    :class="{ 'item-card-exchange': isExchange }"
  >
    <span class="item-status position-absolute text-nowrap">{{ status }}</span>
    <ItemPhoto class="map-item-photo" :item="item" />
    <span class="item-name w-100 overflow-hidden text-center text-nowrap">{{
      item.name
    }}</span>
  </div>
</template>

<style scoped>
.item-card {
  position: relative;
  justify-items: center;
  gap: 3px;
  width: 62px;
  padding: 4px 3px 5px;
  border: 1px solid #d5e1d5;
  border-bottom: 3px solid #43875d;
  border-radius: 10px;
  background: #fff;
  color: #203b29;
  box-shadow: 0 3px 9px #294b303b;
  font-family: inherit;
}

.item-card::after {
  position: absolute;
  top: calc(100% + 2px);
  left: 50%;
  border: 5px solid transparent;
  border-top-color: #43875d;
  transform: translateX(-50%);
  content: "";
}

.item-card-exchange {
  border-bottom-color: #997337;
}

.item-card-exchange::after {
  border-top-color: #997337;
}

.item-status {
  bottom: calc(100% + 3px);
  left: 50%;
  padding: 2px 7px;
  border-radius: 99px;
  background: #e3f3e5;
  color: #245238;
  box-shadow: 0 2px 5px #294b3026;
  font-size: 0.62rem;
  font-weight: 750;
  line-height: 1.2;
  transform: translateX(-50%);
}

.item-card-exchange .item-status {
  background: #f5e8cf;
  color: #674820;
}

.item-card .map-item-photo {
  width: 36px;
  border-radius: 6px;
  background-color: #ecebe3;
}

.item-name {
  font-size: 0.59rem;
  font-weight: 750;
  line-height: 1.15;
  text-overflow: ellipsis;
}

@media (max-width: 440px) {
  .item-card {
    width: 51px;
  }

  .item-card .map-item-photo {
    width: 29px;
  }
}
</style>
