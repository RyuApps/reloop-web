import { createStore } from 'vuex';

export default createStore({
  state: () => ({ favoriteIds: [] }),
  mutations: {
    toggleFavorite(state, id) {
      const index = state.favoriteIds.indexOf(id);
      if (index === -1) state.favoriteIds.push(id);
      else state.favoriteIds.splice(index, 1);
    },
  },
  strict: process.env.NODE_ENV !== 'production',
});
