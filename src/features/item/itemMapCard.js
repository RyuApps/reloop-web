import { h, render } from 'vue';

import ItemMiniCard from './components/ItemMiniCard.vue';

export function createItemMapCard(item, onSelect) {
  const element = document.createElement('div');

  function select(selected) {
    render(h(ItemMiniCard, {
      item,
      selected,
      onClick: (event) => {
        event.stopPropagation();
        onSelect(item);
      },
    }), element);
  }

  select(false);
  return { element, select, remove: () => render(null, element) };
}
