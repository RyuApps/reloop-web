import { createStore } from 'vuex';

export default createStore({
  state: () => ({ favoriteIds: [], previewListings: [] }),
  mutations: {
    savePreviewListing(state, listing) {
      const index = state.previewListings.findIndex(({ id }) => id === listing.id);
      if (index === -1) state.previewListings.push(listing);
      else state.previewListings.splice(index, 1, listing);
    },
    toggleFavorite(state, id) {
      const index = state.favoriteIds.indexOf(id);
      if (index === -1) state.favoriteIds.push(id);
      else state.favoriteIds.splice(index, 1);
    },
  },
  strict: process.env.NODE_ENV !== 'production',
});
