<script setup>
import { computed, nextTick, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useStore } from 'vuex';

import LoadingSpinner from '../../../components/ui/LoadingSpinner.vue';
import { getFirebaseAuth } from '../firebaseAuth';

const modes = {
  login: {
    title: 'ログイン',
    description: '身近なリユースを、ここから始めましょう。',
  },
  register: {
    title: '新規登録',
    description: '無料で登録して、地域のリユースを楽しみましょう。',
  },
  reset: {
    title: 'パスワードの再設定',
    description: '登録したメールアドレスを入力してください。',
  },
};

const router = useRouter();
const route = useRoute();
const store = useStore();
const mode = ref(route.query.mode === 'reset' ? 'reset' : 'login');
const email = ref('');
const username = ref('');
const pendingAction = ref('');
const submitting = computed(() => Boolean(pendingAction.value));
const formPending = computed(() => pendingAction.value === 'form');
const googlePending = computed(() => pendingAction.value === 'google');
const password = ref('');
const showPassword = ref(false);
const status = ref(route.query.session === 'unavailable'
  ? { tone: 'error', message: 'ログイン状態を確認できませんでした。' }
  : null);
const heading = ref(null);
const current = computed(() => modes[mode.value]);
const submitLabel = computed(() => mode.value === 'reset' ? '再設定メールを送る' : current.value.title);

async function open(nextMode) {
  if (submitting.value) return;
  mode.value = nextMode;
  password.value = '';
  showPassword.value = false;
  status.value = null;
  await nextTick();
  heading.value.focus();
}

const authMessages = {
  'auth/invalid-credential': 'メールアドレスまたはパスワードが正しくありません。',
  'auth/invalid-login-credentials': 'メールアドレスまたはパスワードが正しくありません。',
  'auth/wrong-password': 'メールアドレスまたはパスワードが正しくありません。',
  'auth/user-not-found': 'メールアドレスまたはパスワードが正しくありません。',
  'auth/invalid-email': 'メールアドレスをご確認ください。',
  'auth/weak-password': 'パスワードが条件を満たしていません。',
  'auth/password-does-not-meet-requirements': 'パスワードが条件を満たしていません。',
  'auth/too-many-requests': '時間をおいて再度お試しください。',
  'auth/user-disabled': 'このアカウントは利用できません。',
  'auth/popup-blocked': 'ポップアップを許可してから再度お試しください。',
  'auth/account-exists-with-different-credential': 'このメールアドレスは別のログイン方法で登録されています。',
};

getFirebaseAuth().catch(() => {});

async function run(action, source = 'form') {
  if (submitting.value) return false;
  pendingAction.value = source;
  status.value = null;
  try {
    await action();
    return true;
  } catch (error) {
    if (error.code === 'auth/popup-closed-by-user') return false;
    status.value = {
      tone: 'error',
      message: authMessages[error.code] || (error.type && error.message)
        || '認証処理を完了できませんでした。時間をおいて再度お試しください。',
    };
    return false;
  } finally {
    pendingAction.value = '';
    password.value = '';
    showPassword.value = false;
  }
}

async function submit() {
  const address = email.value.trim();
  if (mode.value === 'reset') {
    const sent = await run(async () => {
      const { auth, sdk } = await getFirebaseAuth();
      try {
        await sdk.sendPasswordResetEmail(auth, address);
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
      }
    });
    if (sent) status.value = { tone: 'success', message: '登録済みのメールアドレスには、再設定メールが届きます。' };
    return;
  }

  if (mode.value === 'register') {
    const displayName = username.value.trim();
    if (!displayName) {
      status.value = { tone: 'error', message: '表示名を入力してください。' };
      return;
    }
    const registered = await run(() => store.dispatch('auth/register', {
      email: address, password: password.value, username: displayName,
    }));
    if (registered) {
      username.value = '';
      await open('login');
      status.value = { tone: 'success', message: 'アカウントの登録が完了しました。' };
    }
    return;
  }

  const loggedIn = await run(() => store.dispatch('auth/loginWithPassword', {
    email: address, password: password.value,
  }));
  if (loggedIn) await router.replace({ name: 'member-home' });
}

async function signInWithGoogle() {
  if (await run(() => store.dispatch('auth/loginWithGoogle'), 'google')) {
    await router.replace({ name: 'member-home' });
  }
}
</script>

<template>
  <section class="auth-card" aria-labelledby="auth-title">
    <h2 id="auth-title" ref="heading" tabindex="-1">{{ current.title }}</h2>
    <p class="auth-description">{{ current.description }}</p>

    <form @submit.prevent="submit" @input="status = null">
      <div v-if="mode === 'register'" class="field">
        <label for="auth-username">表示名</label>
        <input
          id="auth-username"
          v-model="username"
          autocomplete="nickname"
          maxlength="30"
          :disabled="submitting"
          required
        >
      </div>

      <div class="field">
        <label for="auth-email">メールアドレス</label>
        <input
          id="auth-email"
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="name@example.com"
          :disabled="submitting"
          required
        >
      </div>

      <div v-if="mode !== 'reset'" class="field">
        <label for="auth-password">パスワード</label>
        <div class="password-field">
          <input
            id="auth-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            :minlength="mode === 'register' ? 8 : undefined"
            :placeholder="mode === 'register' ? '8文字以上' : 'パスワードを入力'"
            :disabled="submitting"
            required
          >
          <button
            type="button"
            class="password-toggle"
            :aria-label="showPassword ? 'パスワードを隠す' : 'パスワードを表示する'"
            @click="showPassword = !showPassword"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <template v-if="showPassword">
                <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                <path d="M9.9 5.2A10.2 10.2 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-2.2 3M6.3 6.3A17 17 0 0 0 2.5 12s3.5 7 9.5 7a9.4 9.4 0 0 0 4.1-1"/>
              </template>
              <template v-else>
                <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/>
                <circle cx="12" cy="12" r="3"/>
              </template>
            </svg>
          </button>
        </div>
      </div>

      <button type="submit" class="submit" :disabled="submitting" :aria-busy="formPending" :aria-label="submitLabel">
        <LoadingSpinner v-if="formPending"/>
        <span v-else>{{ submitLabel }}</span>
      </button>
      <button
        v-if="mode === 'login'"
        type="button"
        class="google-action"
        aria-label="Google でログイン"
        :aria-busy="googlePending"
        :disabled="submitting"
        @click="signInWithGoogle"
      >
        <LoadingSpinner v-if="googlePending"/>
        <svg v-else viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
          <path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.67-.35-3.93H24v7.43h11a9.4 9.4 0 0 1-4.08 6.16v5h6.6c3.86-3.56 6.09-8.8 6.09-14.66Z"/>
          <path fill="#34A853" d="M24 44c5.51 0 10.13-1.82 13.51-4.88l-6.6-5C29.09 35.34 26.75 36 24 36c-5.32 0-9.82-3.59-11.43-8.42H5.76v5.2A20 20 0 0 0 24 44Z"/>
          <path fill="#FBBC05" d="M12.57 27.58a12 12 0 0 1 0-7.16v-5.2H5.76a20 20 0 0 0 0 17.56l6.81-5.2Z"/>
          <path fill="#EA4335" d="M24 12c3 0 5.69 1.03 7.81 3.06l5.86-5.86A19.64 19.64 0 0 0 24 4 20 20 0 0 0 5.76 15.22l6.81 5.2C14.18 15.59 18.68 12 24 12Z"/>
        </svg>
        <span v-if="!googlePending">Google でログイン</span>
      </button>
      <div role="status">
        <p v-if="status" class="auth-status" :class="'auth-status--' + status.tone">
          <span class="auth-status-icon" aria-hidden="true">{{ status.tone === 'error' ? '!' : '✓' }}</span>
          <span>{{ status.message }}</span>
        </p>
      </div>
    </form>

    <button v-if="mode === 'login'" type="button" class="text-button reset-link" :disabled="submitting" @click="open('reset')">
      パスワードを忘れた方はこちら
    </button>

    <div class="auth-footer">
      <template v-if="mode === 'login'">
        <p>アカウントをお持ちでない方</p>
        <button type="button" class="register-action" :disabled="submitting" @click="open('register')">
          新規登録
        </button>
      </template>
      <button v-else type="button" class="text-button" :disabled="submitting" @click="open('login')">
        ログインに戻る
      </button>
    </div>
  </section>
</template>

<style scoped>
.auth-card {
  width: 100%;
  max-width: 424px;
  padding: clamp(23px, 3vw, 40px);
  border-radius: 25px;
  background: #fff;
  font-weight: 400;
  box-shadow: 0 3px 6px #263e2d08, 0 20px 58px #263e2d12;
}

.auth-card button,
.auth-card input {
  font-weight: inherit;
}

h2 {
  margin: 0 0 9px;
  font-size: 1.6rem;
  font-weight: 800;
}

.auth-description {
  margin: 0 0 25px;
  color: var(--reloop-muted);
  font-size: .86rem;
  line-height: 1.8;
}

.field + .field {
  margin-top: 15px;
}

label {
  display: block;
  margin: 0 0 6px;
  font-size: .83rem;
}

input {
  display: block;
  width: 100%;
  min-height: 48px;
  padding: 10px 13px;
  border: 1px solid #d4e0d5;
  border-radius: 9px;
  background: #fbfcfa;
  color: var(--reloop-ink);
  font-size: .88rem;
}

input::placeholder {
  color: #647369;
}

.password-field {
  position: relative;
}

.password-field input {
  padding-right: 64px;
}

.password-toggle,
.text-button {
  padding: 4px;
  border: 0;
  background: transparent;
  color: var(--reloop-green);
  font-size: .78rem;
  text-underline-offset: 3px;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 6px;
  display: grid;
  width: 36px;
  height: 36px;
  padding: 0;
  place-items: center;
  transform: translateY(-50%);
}

.text-button:hover {
  text-decoration: underline;
}

.submit,
.google-action,
.register-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 46px;
  padding: 9px 17px;
  border: 1px solid transparent;
  border-radius: 9px;
  cursor: pointer;
}

.submit,
.google-action {
  font-family: "Google Sans", Roboto, Arial, sans-serif;
  font-size: 14px;
}

.submit {
  margin-top: 21px;
  background: var(--reloop-green);
  color: #fff;
}

.submit:hover {
  background: var(--reloop-green-hover);
}

.google-action {
  gap: 8px;
  margin-top: 10px;
  padding: 0 12px;
  border-color: #747775;
  border-radius: 4px;
  background: #fff;
  color: #1f1f1f;
  text-align: center;
}

.google-action:hover {
  background: #f8faff;
}

.google-action:active {
  background: #edf2fc;
}

.reset-link {
  display: block;
  margin: 11px auto 0;
}

.auth-status {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: 12px 0 0;
  padding: 10px 12px;
  border: 1px solid #d5e6d8;
  border-radius: 10px;
  background: #f2f8f3;
  color: #285439;
  font-size: .8rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.auth-status--error {
  border-color: #f0d5cf;
  background: #fff6f3;
  color: #8d3d32;
}

.auth-status-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 17px;
  height: 17px;
  margin-top: 1px;
  border: 1px solid currentColor;
  border-radius: 50%;
  font-size: .69rem;
  font-weight: 750;
  line-height: 1;
}

.auth-footer {
  position: relative;
  margin-top: 21px;
  padding-top: 16px;
  text-align: center;
}

.auth-footer::before {
  position: absolute;
  inset: 0 -12px auto;
  height: 1px;
  background: radial-gradient(ellipse 50% 50% at center, #c9d7ca 40%, transparent 100%);
  pointer-events: none;
  content: '';
}

.auth-footer p {
  margin: 0 0 10px;
  color: var(--reloop-muted);
  font-size: .78rem;
}

.register-action {
  min-height: 43px;
  border-color: #bfd5c4;
  background: #fff;
  color: var(--reloop-green);
  font-size: .84rem;
}

.register-action:hover {
  border-color: var(--reloop-green);
  background: #f0f7ef;
  color: var(--reloop-green-hover);
}
</style>
