import { createStore } from 'vuex';

import favorites from '../features/item/favoriteStore';
import auth from '../features/auth/authStore';
import messages from '../features/message/messageStore';
import notifications from '../features/notification/notificationStore';
import transactions from '../features/transaction/transactionStore';
import user from '../features/user/profileStore';

const previewStatusTransitions = {
  active: 'withdrawn',
  withdrawn: 'active',
};

export default createStore({
  state: () => ({ favoriteIds: [], previewListings: [] }),
  mutations: {
    clearMemberPreview(state) {
      state.favoriteIds = [];
      state.previewListings = [];
      state.messages = messages.state();
      state.notifications = notifications.state();
      state.transactions = transactions.state();
    },
    savePreviewListing(state, listing) {
      const index = state.previewListings.findIndex(({ id }) => id === listing.id);
      if (index === -1) state.previewListings.push({ ...listing, status: 'active' });
      else state.previewListings.splice(index, 1, { ...listing, status: state.previewListings[index].status });
    },
    setPreviewListingStatus(state, { id, status }) {
      const listing = state.previewListings.find((entry) => entry.id === id);
      if (listing && previewStatusTransitions[listing.status] === status) {
        listing.status = status;
      }
    },
    toggleFavorite(state, id) {
      const index = state.favoriteIds.indexOf(id);
      if (index === -1) state.favoriteIds.push(id);
      else state.favoriteIds.splice(index, 1);
    },
  },
  modules: { auth, favorites, messages, notifications, transactions, user },
  strict: process.env.NODE_ENV !== 'production',
});
