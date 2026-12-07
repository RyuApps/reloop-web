/**
 * 認証状態の管理
 */
import { authApi } from '../../api/auth';
import { getFirebaseAuth } from './firebaseAuth';

export const maximumUsernameLength = 20;

let restorePromise;

function clearSession(commit) {
  commit('clearSession');
  commit('clearMemberNotifications', undefined, { root: true });
  commit('user/clearAccount', undefined, { root: true });
}

async function saveSession({ state, commit }, user, loadAccount) {
  if (state.firebaseUid !== user.uid) clearSession(commit);
  const account = await loadAccount(user.uid);
  const { auth } = await getFirebaseAuth();
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
    throw new Error('ログイン状態が変更されました。');
  }
  commit('setSession', { account, firebaseUid: user.uid });
  commit('user/setAccount', account, { root: true });
  return account;
}

export default {
  namespaced: true,
  state: () => ({ account: null, firebaseUid: null }),
  mutations: {
    setSession(state, { account, firebaseUid }) {
      state.account = account;
      state.firebaseUid = firebaseUid;
    },
    clearSession(state) {
      state.account = null;
      state.firebaseUid = null;
    },
  },
  actions: {
    async loginWithPassword(context, { email, password }) {
      const { sdk, auth } = await getFirebaseAuth();
      const { user } = await sdk.signInWithEmailAndPassword(auth, email, password);
      return saveSession(context, user, authApi.getAccount);
    },

    async loginWithGoogle(context) {
      const { sdk, auth } = await getFirebaseAuth();
      const { user } = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
      return saveSession(context, user, async (uid) => {
        try {
          return await authApi.getAccount(uid);
        } catch (error) {
          if (error.type !== 'ACCOUNT_NOT_REGISTERED') throw error;
          const username = (user.displayName || '').trim().slice(0, maximumUsernameLength).trim() || 'ReLoopユーザー';
          return authApi.register(username, uid);
        }
      });
    },

    async register({ dispatch }, { email, password, username }) {
      const { sdk, auth } = await getFirebaseAuth();
      let credential;
      try {
        credential = await sdk.createUserWithEmailAndPassword(auth, email, password);
      } catch (error) {
        if (error.code !== 'auth/email-already-in-use') throw error;
        // 初回のプロフィール登録が途中で失敗した場合も本人確認のうえで再開する。
        credential = await sdk.signInWithEmailAndPassword(auth, email, password);
      }
      await authApi.register(username, credential.user.uid);
      if (auth.currentUser && auth.currentUser.uid === credential.user.uid) {
        await dispatch('logout');
      }
    },

    restoreSession(context) {
      if (!restorePromise) {
        restorePromise = (async () => {
          const { auth } = await getFirebaseAuth();
          await auth.authStateReady();
          const user = auth.currentUser;
          if (user && context.state.firebaseUid === user.uid) return true;

          if (!user) {
            clearSession(context.commit);
            return false;
          }

          await saveSession(context, user, authApi.getAccount);
          return true;
        })().finally(() => { restorePromise = null; });
      }
      return restorePromise;
    },

    async logout({ commit }) {
      const { sdk, auth } = await getFirebaseAuth();
      await sdk.signOut(auth);
      clearSession(commit);
    },
  },
};
