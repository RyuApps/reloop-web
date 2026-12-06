export const profileLimits = { name: 30, area: 60, bio: 300 };

function emptyProfile() {
  return { name: 'ReLoopユーザー', area: '', bio: '', avatar: '' };
}

export default {
  namespaced: true,
  state: () => ({ accountUid: null, profile: emptyProfile() }),
  mutations: {
    setAccount(state, account) {
      if (state.accountUid !== account.uid) state.profile = emptyProfile();
      state.accountUid = account.uid;
      state.profile.name = account.username;
    },
    clearAccount(state) {
      state.accountUid = null;
      state.profile = emptyProfile();
    },
    updateProfile(state, { name, area, bio, avatar }) {
      const fields = { name: name.trim(), area: area.trim(), bio: bio.trim() };
      if (!fields.name || !fields.area || Object.keys(profileLimits).some((field) => fields[field].length > profileLimits[field])) {
        return;
      }
      state.profile = { ...fields, avatar: avatar || state.profile.avatar };
    },
  },
};
