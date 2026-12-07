<script setup>
/**
 * 近隣アイテムの地図
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { divIcon, map as createMap, marker, tileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";

import { createItemMapCard } from "./itemMapCard";
import { itemsForOverview, sampleItems } from "./sampleItems";
import { mountOpenFreeMap } from "./openFreeMap";

const props = defineProps({
  viewport: { type: Object, default: null },
});

const emit = defineEmits(["provider-change", "ready"]);

const mapElement = ref(null);
const tilesUnavailable = ref(false);
const controller = new AbortController();
const cards = [];
let map;
let openFreeMap;
let viewportObserver;

function getPadding() {
  const bounds = mapElement.value.getBoundingClientRect();
  const visible = props.viewport
    ? props.viewport.getBoundingClientRect()
    : bounds;
  return {
    top: Math.round(visible.top - bounds.top + 83),
    right: Math.round(bounds.right - visible.right + 29),
    bottom: Math.round(bounds.bottom - visible.bottom + 22),
    left: Math.round(visible.left - bounds.left + 29),
  };
}

function fitTileMap() {
  const padding = getPadding();
  const items = itemsForOverview(sampleItems, mapElement.value.clientWidth);
  map.fitBounds(
    items.map((item) => item.coordinates),
    {
      paddingTopLeft: [padding.left, padding.top],
      paddingBottomRight: [padding.right, padding.bottom],
      maxZoom: 13,
      animate: false,
    },
  );
}

function mountTileMap() {
  map = createMap(mapElement.value, {
    attributionControl: false,
    zoomControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false,
    boxZoom: false,
    keyboard: false,
    minZoom: 10,
    maxZoom: 16,
  });

  fitTileMap();

  tileLayer("https://cyberjapandata.gsi.go.jp/xyz/blank/{z}/{x}/{y}.png", {
    maxNativeZoom: 14,
    noWrap: true,
  })
    .once("load", () => emit("ready"))
    .on("tileload", () => {
      tilesUnavailable.value = false;
    })
    .on("load", () => {
      tilesUnavailable.value = !mapElement.value.querySelector(
        ".leaflet-tile-loaded",
      );
    })
    .addTo(map);

  for (const item of sampleItems) {
    const card = createItemMapCard(item);

    marker(item.coordinates, {
      keyboard: false,
      interactive: false,
      icon: divIcon({
        className: "item-map-card",
        html: card.element,
        iconSize: [62, 60],
        iconAnchor: [31, 65],
      }),
    }).addTo(map);

    cards.push(card);
  }
}

onMounted(async () => {
  try {
    openFreeMap = await mountOpenFreeMap(
      mapElement.value,
      sampleItems,
      controller.signal,
      getPadding,
    );
    if (controller.signal.aborted) return;

    emit("provider-change", "openfreemap");
    emit("ready");
  } catch {
    if (controller.signal.aborted) return;

    mountTileMap();
    emit("provider-change", "gsi");
  }

  if (props.viewport && typeof ResizeObserver === "function") {
    viewportObserver = new ResizeObserver(() => {
      if (openFreeMap) openFreeMap.resize();
      else if (map) {
        map.invalidateSize({ pan: false });
        fitTileMap();
      }
    });
    viewportObserver.observe(props.viewport);
  }
});

onBeforeUnmount(() => {
  if (viewportObserver) viewportObserver.disconnect();
  controller.abort();
  cards.forEach((card) => card.remove());
  if (map) map.remove();
});
</script>

<template>
  <section
    class="neighborhood-map overflow-hidden"
    aria-label="近くのアイテム例"
  >
    <div
      ref="mapElement"
      class="map-canvas w-100 h-100"
      role="region"
      aria-label="東京のアイテムマップ"
    />
    <Teleport v-if="viewport" :to="viewport">
      <p
        v-if="tilesUnavailable"
        class="map-status position-absolute m-0 bg-white pe-none"
        role="status"
      >
        地図を読み込めませんでした
      </p>
    </Teleport>
  </section>
</template>

<style scoped>
.neighborhood-map {
  position: absolute;
  inset: 0;
  cursor: default;
}

.map-canvas {
  background: #e8eee4;
}

.map-canvas,
.map-canvas :deep(*) {
  pointer-events: none !important;
}

.map-canvas :deep(.openfreemap-canvas) {
  width: 100%;
  height: 100%;
}

.map-status {
  z-index: 500;
  top: 50%;
  left: 50%;
  width: max-content;
  max-width: calc(100% - 24px);
  transform: translate(-50%, -50%);
  padding: 7px 11px;
  border: 1px solid #dbe8db;
  border-radius: 20px;
  box-shadow: 0 2px 9px #294b301b;
  color: #2c563c;
  font-size: 0.74rem;
  font-weight: 750;
}

@media (max-width: 440px) {
  .map-canvas :deep(.item-map-card) {
    display: grid;
    justify-items: center;
  }
}
</style>
