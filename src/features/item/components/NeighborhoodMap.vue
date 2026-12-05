<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { divIcon, map as createMap, marker, tileLayer } from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { createItemMapCard } from '../itemMapCard';
import { itemsForOverview, sampleItems } from '../sampleItems';
import { mountOpenFreeMap } from '../openFreeMap';

const props = defineProps({
  viewport: { type: Object, default: null },
});

const emit = defineEmits(['provider-change']);

const mapElement = ref(null);
let selectedItem;
const tilesUnavailable = ref(false);
const mode = ref('loading');
const overview = ref(true);
const controller = new AbortController();
const markers = new Map();
let map;
let openFreeMap;
let viewportObserver;

function getPadding() {
  const bounds = mapElement.value.getBoundingClientRect();
  const visible = props.viewport ? props.viewport.getBoundingClientRect() : bounds;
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
  map.fitBounds(items.map((item) => item.coordinates), {
    paddingTopLeft: [padding.left, padding.top],
    paddingBottomRight: [padding.right, padding.bottom],
    maxZoom: 13,
    animate: false,
  });
}

function showItem(item) {
  selectedItem = item;
  if (openFreeMap) {
    overview.value = false;
    openFreeMap.showItem(item);
    return;
  }

  for (const [id, { card, pin }] of markers) {
    const selected = id === item.id;
    card.select(selected);
    pin.setZIndexOffset(selected ? 1000 : 0);
  }

  const { pin } = markers.get(item.id);
  const padding = getPadding();
  map.panInside(pin.getLatLng(), {
    paddingTopLeft: [padding.left, padding.top],
    paddingBottomRight: [padding.right, padding.bottom],
  });
}

function showOverview() {
  overview.value = true;
  openFreeMap.showOverview();
}

function showStreet() {
  overview.value = false;
  openFreeMap.showStreet(selectedItem);
}

function mountTileMap() {
  map = createMap(mapElement.value, {
    attributionControl: false,
    zoomControl: false,
    scrollWheelZoom: false,
    minZoom: 10,
    maxZoom: 16,
  });

  fitTileMap();

  tileLayer('https://cyberjapandata.gsi.go.jp/xyz/blank/{z}/{x}/{y}.png', {
    maxNativeZoom: 14,
    noWrap: true,
  })
    .on('tileload', () => { tilesUnavailable.value = false; })
    .on('load', () => {
      tilesUnavailable.value = !mapElement.value.querySelector('.leaflet-tile-loaded');
    })
    .addTo(map);

  for (const item of sampleItems) {
    const card = createItemMapCard(item, showItem);

    const pin = marker(item.coordinates, {
      keyboard: false,
      icon: divIcon({
        className: 'item-map-card',
        html: card.element,
        iconSize: [62, 60],
        iconAnchor: [31, 65],
      }),
    })
      .addTo(map);

    markers.set(item.id, { card, pin });
  }
}

onMounted(async () => {
  try {
    openFreeMap = await mountOpenFreeMap(
      mapElement.value,
      sampleItems,
      showItem,
      controller.signal,
      getPadding,
    );
    if (controller.signal.aborted) return;

    mode.value = '3d';
    emit('provider-change', 'openfreemap');
  } catch {
    if (controller.signal.aborted) return;

    mode.value = '2d';
    mountTileMap();
    emit('provider-change', 'gsi');
  }

  if (props.viewport && typeof ResizeObserver === 'function') {
    viewportObserver = new ResizeObserver(() => {
      if (openFreeMap && overview.value) openFreeMap.showOverview(0);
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
  markers.forEach(({ card }) => card.remove());
  if (map) map.remove();
});
</script>

<template>
  <section class="neighborhood-map" aria-labelledby="map-title">
    <div ref="mapElement" class="map-canvas" role="region" aria-label="東京のアイテムマップ" />
    <Teleport v-if="viewport" :to="viewport">
      <div class="map-heading">
        <h2 id="map-title" class="map-title">近くのアイテム例</h2>
        <div v-if="mode === '3d'" class="map-views" role="group" aria-label="地図の表示">
          <button type="button" :aria-pressed="!overview" @click="showStreet">3D</button>
          <button type="button" :aria-pressed="overview" @click="showOverview">全体</button>
        </div>
        <span v-else-if="mode === '2d'" class="map-mode" role="status">2D 地図</span>
      </div>
      <p v-if="mode === 'loading'" class="map-status" role="status">3D マップを読み込んでいます</p>
      <p v-else-if="tilesUnavailable" class="map-status" role="status">地図を読み込めませんでした</p>
    </Teleport>
  </section>
</template>

<style scoped>
.neighborhood-map {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.map-canvas {
  width: 100%;
  height: 100%;
  background: #e8eee4;
}

.map-canvas :deep(.openfreemap-canvas) {
  width: 100%;
  height: 100%;
}

.map-heading {
  position: absolute;
  z-index: 500;
  top: 8px;
  left: 50%;
  width: max-content;
  transform: translateX(-50%);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  justify-content: center;
  pointer-events: none;
}

.map-title,
.map-status,
.map-mode {
  margin: 0;
  padding: 7px 11px;
  border: 1px solid #dbe8db;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 2px 9px #294b301b;
  color: #2c563c;
  font-size: .74rem;
  font-weight: 750;
  pointer-events: none;
}

.map-views {
  display: flex;
  padding: 3px;
  border: 1px solid #dbe8db;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 2px 9px #294b301b;
  pointer-events: auto;
}

.map-views button {
  padding: 3px 9px;
  border: 0;
  border-radius: 14px;
  background: transparent;
  color: #2c563c;
  font-size: .72rem;
  font-weight: 750;
}

.map-views button[aria-pressed='true'] {
  background: #246b45;
  color: #fff;
}

.map-status {
  position: absolute;
  z-index: 500;
  top: 50%;
  left: 50%;
  width: max-content;
  max-width: calc(100% - 24px);
  transform: translate(-50%, -50%);
}

@media (max-width: 440px) {
  .map-canvas :deep(.item-map-card) {
    display: grid;
    justify-items: center;
  }
}
</style>
