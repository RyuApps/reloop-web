import { createItemMapCard } from './itemMapCard';
import { itemsForOverview } from './sampleItems';

const mapLibreDist = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.18.0/dist';
const libertyStyle = 'https://tiles.openfreemap.org/styles/liberty';
const startupTimeout = 10000;
let mapLibrePromise;

function loadMapLibre() {
  if (mapLibrePromise) return mapLibrePromise;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = `${mapLibreDist}/maplibre-gl.css`;

  const script = document.createElement('script');
  script.src = `${mapLibreDist}/maplibre-gl.js`;
  script.async = true;

  mapLibrePromise = new Promise((resolve, reject) => {
    function fail() {
      clearTimeout(timer);
      reject(new Error('MapLibre GL JS を読み込めませんでした'));
    }

    let remaining = 2;
    function ready() {
      remaining -= 1;
      if (remaining === 0) {
        clearTimeout(timer);
        if (window.maplibregl) resolve(window.maplibregl);
        else fail();
      }
    }

    const timer = setTimeout(fail, startupTimeout);
    for (const asset of [css, script]) {
      asset.onload = ready;
      asset.onerror = fail;
      document.head.append(asset);
    }
  }).catch((error) => {
    css.remove();
    script.remove();
    mapLibrePromise = undefined;
    throw error;
  });

  return mapLibrePromise;
}

function coordinatesFor(item) {
  const [latitude, longitude] = item.coordinates;
  return [longitude, latitude];
}

export async function mountOpenFreeMap(container, items, onSelect, signal, getPadding) {
  const lib = await loadMapLibre();
  if (signal.aborted) return undefined;

  const initialItem = items.find((item) => item.id === 'bookshelf') || items[0];
  const camera = { zoom: 15.75, pitch: 53, bearing: -22 };
  const overview = {
    pitch: 0,
    bearing: 0,
    maxZoom: 13,
  };
  function overviewBounds() {
    const bounds = new lib.LngLatBounds();
    itemsForOverview(items, container.clientWidth).forEach((item) => bounds.extend(coordinatesFor(item)));
    return bounds;
  }

  const cards = new Map();
  const canvas = document.createElement('div');
  canvas.className = 'openfreemap-canvas';
  container.append(canvas);

  let map;
  try {
    map = new lib.Map({
      container: canvas,
      style: libertyStyle,
      bounds: overviewBounds(),
      fitBoundsOptions: { ...overview, padding: getPadding() },
      maxZoom: 18,
      maxPitch: 65,
      scrollZoom: false,
      attributionControl: false,
    });
  } catch (error) {
    canvas.remove();
    throw error;
  }

  function destroy() {
    cards.forEach((card) => card.remove());
    map.remove();
    canvas.remove();
  }
  signal.addEventListener('abort', destroy, { once: true });

  map.once('style.load', () => {
    for (const layer of map.getStyle().layers) {
      if (layer.type === 'symbol') map.removeLayer(layer.id);
    }
  });

  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error('地図の読み込みがタイムアウトしました')), startupTimeout);

      function finish(error) {
        clearTimeout(timer);
        map.off('load', onLoad);
        signal.removeEventListener('abort', onAbort);
        if (error) reject(error);
        else resolve();
      }

      function onLoad() {
        finish();
      }

      function onAbort() {
        finish(new Error('地図の読み込みを中止しました'));
      }

      map.once('load', onLoad);
      signal.addEventListener('abort', onAbort, { once: true });
    });

    if (signal.aborted) return undefined;

    for (const item of items) {
      const card = createItemMapCard(item, onSelect);
      new lib.Marker({ element: card.element, anchor: 'bottom', offset: [0, -5] })
        .setLngLat(coordinatesFor(item))
        .addTo(map);
      cards.set(item.id, card);
    }

    function focusStreet(item) {
      const padding = getPadding();
      map.easeTo({
        center: coordinatesFor(item),
        ...camera,
        offset: [(padding.left - padding.right) / 2, (padding.top - padding.bottom) / 2],
        duration: 650,
      });
    }

    return {
      showItem(item) {
        cards.forEach((card, id) => card.select(id === item.id));
        focusStreet(item);
      },
      showOverview(duration = 600) {
        map.resize();
        map.fitBounds(overviewBounds(), { ...overview, padding: getPadding(), duration });
      },
      showStreet(item) {
        focusStreet(item || initialItem);
      },
    };
  } catch (error) {
    signal.removeEventListener('abort', destroy);
    if (!signal.aborted) destroy();
    throw error;
  }
}
