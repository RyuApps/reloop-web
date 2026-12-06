export const profileLimits = { name: 30, area: 60, bio: 300 };

export default {
  namespaced: true,
  state: () => ({
    profile: {
      name: 'ReLoopユーザー',
      area: '世田谷区',
      bio: '',
      avatar: '',
    },
  }),
  mutations: {
    updateProfile(state, { name, area, bio, avatar }) {
      const fields = { name: name.trim(), area: area.trim(), bio: bio.trim() };
      if (!fields.name || !fields.area || Object.keys(profileLimits).some((field) => fields[field].length > profileLimits[field])) {
        return;
      }
      state.profile = { ...fields, avatar: avatar || state.profile.avatar };
    },
  },
};
