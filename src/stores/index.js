/**
 * Vuex ストアの組み立て
 */
import { createStore } from 'vuex';

import favorites from '../features/item/favoriteStore';
import auth from '../features/auth/authStore';
import notifications from '../features/notification/notificationStore';
import user from '../features/user/profileStore';

export default createStore({
  mutations: {
    clearMemberNotifications(state) {
      state.notifications = notifications.state();
    },
  },
  modules: { auth, favorites, notifications, user },
  strict: process.env.NODE_ENV !== 'production',
});
