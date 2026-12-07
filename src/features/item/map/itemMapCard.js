/**
 * 地図上のカードの描画
 */
import { h, render } from 'vue';

import ItemMiniCard from './ItemMiniCard.vue';

export function createItemMapCard(item) {
  const element = document.createElement('div');
  render(h(ItemMiniCard, { item }), element);
  return { element, remove: () => render(null, element) };
}
