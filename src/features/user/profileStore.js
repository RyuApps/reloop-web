/**
 * プロフィールの状態管理
 */
import { profileApi } from '../../api/profile';

export const profileLimits = { name: 30, area: 60, bio: 300 };

const profileRequests = new WeakMap();

function emptyProfile() {
  return { name: 'ReLoopユーザー', area: '', bio: '', avatar: '' };
}

export default {
  namespaced: true,
  state: () => ({ accountUid: null, profile: emptyProfile() }),
  mutations: {
    setAccount(state, account) {
      if (state.accountUid !== account.uid) {
        profileRequests.delete(state);
        state.profile = emptyProfile();
      }
      state.accountUid = account.uid;
      state.profile.name = account.username;
    },
    clearAccount(state) {
      profileRequests.delete(state);
      state.accountUid = null;
      state.profile = emptyProfile();
    },
    setAvatar(state, avatar) {
      state.profile.avatar = avatar;
    },
    setProfile(state, { name, area, bio, avatar }) {
      state.profile = { name, area: area || '', bio: bio || '', avatar: avatar || '' };
    },
  },
  actions: {
    async loadProfile({ state, commit, rootState }) {
      const uid = rootState.auth.firebaseUid;
      if (!uid) return false;
      const pending = profileRequests.get(state);
      if (pending && pending.uid === uid) return pending.promise;

      const request = { uid, promise: null };
      request.promise = profileApi.get(uid).then((profile) => {
        if (rootState.auth.firebaseUid !== uid || profileRequests.get(state) !== request) return false;
        commit('setProfile', profile);
        return true;
      }).finally(() => {
        if (profileRequests.get(state) === request) profileRequests.delete(state);
      });
      profileRequests.set(state, request);
      return request.promise;
    },

    async saveAvatar({ commit, rootState }, image) {
      const uid = rootState.auth.firebaseUid;
      const profile = await profileApi.updateAvatar(image, uid);
      if (rootState.auth.firebaseUid !== uid) return false;
      commit('setAvatar', profile.avatar);
      return true;
    },

    async saveProfile({ commit, rootState }, { name, area, bio }) {
      const uid = rootState.auth.firebaseUid;
      const profile = await profileApi.update({ name, area, bio }, uid);
      if (rootState.auth.firebaseUid !== uid) return false;
      commit('setProfile', profile);
      return true;
    },
  },
};
