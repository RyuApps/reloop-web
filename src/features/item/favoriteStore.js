/**
 * お気に入りの状態管理
 */
import { favoritesApi } from '../../api/favorites';

export default {
  namespaced: true,
  state: () => ({ items: [], status: 'idle', pending: false, error: '', revision: 0 }),
  mutations: {
    update(state, changes) {
      Object.assign(state, changes);
    },
  },
  actions: {
    async load({ state, commit, rootState }, uid) {
      if (!uid || state.status === 'loading') return;
      const revision = state.revision;
      const isCurrent = () => state.revision === revision && rootState.auth.firebaseUid === uid;
      commit('update', { status: 'loading', error: '' });
      try {
        const items = await favoritesApi.list(uid);
        if (!Array.isArray(items)) throw new Error('お気に入りの応答形式が不正です。');
        if (isCurrent()) commit('update', { items, status: 'ready' });
      } catch {
        if (isCurrent()) commit('update', { status: 'error' });
      }
    },

    async toggle({ state, rootState, commit }, item) {
      const uid = rootState.auth.firebaseUid;
      if (!uid || state.status !== 'ready' || state.pending) return;

      const revision = state.revision;
      const isCurrent = () => state.revision === revision && rootState.auth.firebaseUid === uid;
      const previousItems = state.items;
      const selected = !previousItems.some(({ uid: savedUid }) => savedUid === item.uid);
      const items = selected ? [item, ...previousItems] : previousItems.filter(({ uid: savedUid }) => savedUid !== item.uid);
      commit('update', { items, pending: true, error: '' });
      try {
        await favoritesApi.set(item.uid, selected, uid);
      } catch {
        if (isCurrent()) {
          commit('update', {
            items: previousItems,
            error: 'お気に入りを更新できませんでした。もう一度お試しください。',
          });
        }
      } finally {
        if (isCurrent()) commit('update', { pending: false });
      }
    },
  },
};
