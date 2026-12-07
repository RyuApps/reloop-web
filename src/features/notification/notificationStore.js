/**
 * お知らせの状態管理
 */
import { notificationsApi } from '../../api/notifications';

function notificationEntry(entry) {
  const target = entry.transactionUid
    ? { name: 'transaction-detail', params: { id: entry.transactionUid } }
    : entry.partnerUid ? { name: 'messages', query: { conversation: entry.partnerUid } } : null;

  return { ...entry, id: entry.uid, target };
}

export default {
  namespaced: true,
  state: () => ({ entries: [], status: 'loading', refreshing: false, pending: 0, error: '', revision: 0 }),
  getters: {
    unreadCount: (state) => state.entries.filter(({ unread }) => unread).length,
  },
  mutations: {
    update(state, changes) {
      Object.assign(state, changes);
    },
    markRead(state, id) {
      for (const entry of state.entries) {
        if (!id || entry.id === id) entry.unread = false;
      }
    },
  },
  actions: {
    async load({ state, commit, rootState }) {
      const uid = rootState.auth.firebaseUid;
      if (!uid || state.refreshing || state.pending) return;
      const revision = state.revision;
      const isCurrent = () => revision === state.revision && uid === rootState.auth.firebaseUid;
      commit('update', { refreshing: true });
      if (state.status === 'error') commit('update', { status: 'loading' });
      try {
        const entries = await notificationsApi.list(uid);
        if (!Array.isArray(entries)) throw new Error('お知らせの応答形式が不正です。');
        if (isCurrent() && !state.pending) commit('update', { entries: entries.map(notificationEntry), status: 'ready' });
      } catch {
        if (isCurrent() && state.status !== 'ready') commit('update', { status: 'error' });
      } finally {
        if (isCurrent()) commit('update', { refreshing: false });
      }
    },

    async markRead({ state, commit, rootState }, id) {
      const uid = rootState.auth.firebaseUid;
      if (!uid || !state.entries.some((entry) => entry.unread && (!id || entry.id === id))) return;

      const revision = state.revision + 1;
      commit('update', { pending: state.pending + 1, error: '', revision, refreshing: false });
      try {
        await notificationsApi.markRead(id, uid);
        if (uid === rootState.auth.firebaseUid) commit('markRead', id);
      } catch {
        if (uid === rootState.auth.firebaseUid) commit('update', { error: '既読にできませんでした。再度お試しください。' });
      } finally {
        if (uid === rootState.auth.firebaseUid) commit('update', { pending: Math.max(0, state.pending - 1) });
      }
    },
  },
};
