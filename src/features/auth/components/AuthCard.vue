<script setup>
/**
 * ログイン・会員登録・パスワード再設定フォーム
 */
import { computed, nextTick, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useStore } from "vuex";

import LoadingSpinner from "../../../components/LoadingSpinner.vue";
import { maximumUsernameLength } from "../authStore";
import { getFirebaseAuth } from "../firebaseAuth";

const modes = {
  login: {
    title: "ログイン",
    description: "身近なリユースを、ここから始めましょう。",
  },
  register: {
    title: "新規登録",
    description: "無料で登録して、地域のリユースを楽しみましょう。",
  },
  reset: {
    title: "パスワードの再設定",
    description: "登録したメールアドレスを入力してください。",
  },
};

const router = useRouter();
const route = useRoute();
const store = useStore();
const mode = ref(route.query.mode === "reset" ? "reset" : "login");
const email = ref("");
const username = ref("");
const pendingAction = ref("");
const submitting = computed(() => Boolean(pendingAction.value));
const formPending = computed(() => pendingAction.value === "form");
const googlePending = computed(() => pendingAction.value === "google");
const minimumPasswordLength = 8;
const password = ref("");
const passwordConfirmation = ref("");
const showPassword = ref(false);
const status = ref(
  route.query.session === "unavailable"
    ? { tone: "error", message: "ログイン状態を確認できませんでした。" }
    : null,
);
const heading = ref(null);
const fieldError = ref(null);
const current = computed(() => modes[mode.value]);
const submitLabel = computed(() =>
  mode.value === "reset" ? "再設定メールを送る" : current.value.title,
);

async function open(nextMode) {
  if (submitting.value) return;
  mode.value = nextMode;
  fieldError.value = null;
  password.value = "";
  passwordConfirmation.value = "";
  showPassword.value = false;
  status.value = null;
  await nextTick();
  heading.value.focus();
}

const authMessages = {
  "auth/invalid-credential":
    "メールアドレスまたはパスワードが正しくありません。",
  "auth/invalid-login-credentials":
    "メールアドレスまたはパスワードが正しくありません。",
  "auth/wrong-password": "メールアドレスまたはパスワードが正しくありません。",
  "auth/user-not-found": "メールアドレスまたはパスワードが正しくありません。",
  "auth/invalid-email": "メールアドレスをご確認ください。",
  "auth/weak-password": "パスワードが条件を満たしていません。",
  "auth/password-does-not-meet-requirements":
    "パスワードが条件を満たしていません。",
  "auth/too-many-requests": "時間をおいて再度お試しください。",
  "auth/user-disabled": "このアカウントは利用できません。",
  "auth/popup-blocked": "ポップアップを許可してから再度お試しください。",
  "auth/account-exists-with-different-credential":
    "このメールアドレスは別のログイン方法で登録されています。",
};

getFirebaseAuth().catch(() => {});

async function run(action, source = "form") {
  if (submitting.value) return false;
  pendingAction.value = source;
  status.value = null;
  try {
    await action();
    return true;
  } catch (error) {
    if (error.code === "auth/popup-closed-by-user") return false;
    status.value = {
      tone: "error",
      message:
        authMessages[error.code] ||
        (error.type && error.message) ||
        "認証処理を完了できませんでした。時間をおいて再度お試しください。",
    };
    return false;
  } finally {
    pendingAction.value = "";
    password.value = "";
    passwordConfirmation.value = "";
    showPassword.value = false;
  }
}

function validateForm(form) {
  const fields = form.elements;
  if (mode.value === "register") {
    const displayName = username.value.trim();
    if (!displayName) {
      return { field: "username", message: "表示名を入力してください。" };
    }
    if (displayName.length > maximumUsernameLength) {
      return {
        field: "username",
        message: `表示名は${maximumUsernameLength}文字以内で入力してください。`,
      };
    }
  }
  if (!email.value.trim()) {
    return { field: "email", message: "メールアドレスを入力してください。" };
  }
  if (fields["auth-email"].validity.typeMismatch) {
    return {
      field: "email",
      message: "メールアドレスの形式をご確認ください。",
    };
  }
  if (mode.value === "reset") return null;
  if (!password.value) {
    return { field: "password", message: "パスワードを入力してください。" };
  }
  if (mode.value === "login") return null;
  if (
    password.value.length < minimumPasswordLength ||
    !/[A-Za-z]/.test(password.value) ||
    !/[0-9]/.test(password.value)
  ) {
    return {
      field: "password",
      message: `パスワードは半角英字と数字を含め、${minimumPasswordLength}文字以上で入力してください。`,
    };
  }
  if (!passwordConfirmation.value) {
    return {
      field: "password-confirmation",
      message: "確認用のパスワードを入力してください。",
    };
  }
  if (password.value !== passwordConfirmation.value) {
    return {
      field: "password-confirmation",
      message: "パスワードが一致しません。",
    };
  }
  return null;
}

async function submit(event) {
  if (submitting.value) return;

  const form = event.currentTarget;
  status.value = null;
  fieldError.value = validateForm(form);
  if (fieldError.value) {
    form.elements["auth-" + fieldError.value.field].focus();
    return;
  }

  const address = email.value.trim();
  if (mode.value === "reset") {
    const sent = await run(async () => {
      const { auth, sdk } = await getFirebaseAuth();
      try {
        await sdk.sendPasswordResetEmail(auth, address);
      } catch (error) {
        if (error.code !== "auth/user-not-found") throw error;
      }
    });
    if (sent)
      status.value = {
        tone: "success",
        message: "登録済みのメールアドレスには、再設定メールが届きます。",
      };
    return;
  }

  if (mode.value === "register") {
    const displayName = username.value.trim();
    const registered = await run(() =>
      store.dispatch("auth/register", {
        email: address,
        password: password.value,
        username: displayName,
      }),
    );
    if (registered) {
      username.value = "";
      await open("login");
    }
    return;
  }

  const loggedIn = await run(() =>
    store.dispatch("auth/loginWithPassword", {
      email: address,
      password: password.value,
    }),
  );
  if (loggedIn) await router.replace({ name: "member-home" });
}

async function signInWithGoogle() {
  fieldError.value = null;
  if (await run(() => store.dispatch("auth/loginWithGoogle"), "google")) {
    await router.replace({ name: "member-home" });
  }
}
</script>

<template>
  <section
    class="auth-card w-100 bg-white fw-normal"
    aria-labelledby="auth-title"
  >
    <h2 id="auth-title" ref="heading" tabindex="-1">{{ current.title }}</h2>
    <p class="auth-description">{{ current.description }}</p>

    <form
      novalidate
      @submit.prevent="submit"
      @input="
        status = null;
        fieldError = null;
      "
    >
      <div v-if="mode === 'register'" class="field">
        <label class="d-block" for="auth-username">表示名</label>
        <input
          class="d-block w-100"
          id="auth-username"
          :aria-invalid="
            fieldError && fieldError.field === 'username' ? true : undefined
          "
          :aria-describedby="
            fieldError && fieldError.field === 'username'
              ? 'auth-username-error'
              : undefined
          "
          v-model="username"
          autocomplete="nickname"
          placeholder="例：さくら"
          :maxlength="maximumUsernameLength"
          :disabled="submitting"
          required
        />
        <p
          v-if="fieldError && fieldError.field === 'username'"
          id="auth-username-error"
          class="field-error"
          role="alert"
        >
          {{ fieldError.message }}
        </p>
      </div>

      <div class="field">
        <label class="d-block" for="auth-email">メールアドレス</label>
        <input
          class="d-block w-100"
          id="auth-email"
          :aria-invalid="
            fieldError && fieldError.field === 'email' ? true : undefined
          "
          :aria-describedby="
            fieldError && fieldError.field === 'email'
              ? 'auth-email-error'
              : undefined
          "
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="例：name@example.com"
          :disabled="submitting"
          required
        />
        <p
          v-if="fieldError && fieldError.field === 'email'"
          id="auth-email-error"
          class="field-error"
          role="alert"
        >
          {{ fieldError.message }}
        </p>
      </div>

      <div v-if="mode !== 'reset'" class="field">
        <label class="d-block" for="auth-password">パスワード</label>
        <div class="password-field position-relative">
          <input
            class="d-block w-100"
            id="auth-password"
            :aria-invalid="
              fieldError && fieldError.field === 'password' ? true : undefined
            "
            :aria-describedby="
              fieldError && fieldError.field === 'password'
                ? 'auth-password-error'
                : undefined
            "
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="
              mode === 'register' ? 'new-password' : 'current-password'
            "
            :minlength="mode === 'register' ? minimumPasswordLength : undefined"
            placeholder="パスワードを入力してください"
            :disabled="submitting"
            required
          />
          <button
            type="button"
            class="password-toggle position-absolute top-50 d-grid p-0 border-0 bg-transparent"
            :aria-label="
              showPassword ? 'パスワードを隠す' : 'パスワードを表示する'
            "
            @click="showPassword = !showPassword"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <template v-if="showPassword">
                <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path
                  d="M9.9 5.2A10.2 10.2 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-2.2 3M6.3 6.3A17 17 0 0 0 2.5 12s3.5 7 9.5 7a9.4 9.4 0 0 0 4.1-1"
                />
              </template>
              <template v-else>
                <path
                  d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"
                />
                <circle cx="12" cy="12" r="3" />
              </template>
            </svg>
          </button>
        </div>
        <p
          v-if="fieldError && fieldError.field === 'password'"
          id="auth-password-error"
          class="field-error"
          role="alert"
        >
          {{ fieldError.message }}
        </p>
      </div>

      <div v-if="mode === 'register'" class="field">
        <label class="d-block" for="auth-password-confirmation"
          >パスワード（確認）</label
        >
        <input
          class="d-block w-100"
          id="auth-password-confirmation"
          :aria-invalid="
            fieldError && fieldError.field === 'password-confirmation'
              ? true
              : undefined
          "
          :aria-describedby="
            fieldError && fieldError.field === 'password-confirmation'
              ? 'auth-password-confirmation-error'
              : undefined
          "
          v-model="passwordConfirmation"
          type="password"
          autocomplete="new-password"
          placeholder="パスワードを再入力してください"
          :disabled="submitting"
          required
        />
        <p
          v-if="fieldError && fieldError.field === 'password-confirmation'"
          id="auth-password-confirmation-error"
          class="field-error"
          role="alert"
        >
          {{ fieldError.message }}
        </p>
      </div>

      <button
        type="submit"
        class="btn submit d-flex w-100 align-items-center justify-content-center"
        :disabled="submitting"
        :aria-busy="formPending"
        :aria-label="submitLabel"
      >
        <LoadingSpinner v-if="formPending" />
        <span v-else>{{ submitLabel }}</span>
      </button>
      <button
        v-if="mode === 'login'"
        type="button"
        class="google-action d-flex w-100 align-items-center justify-content-center gap-2 text-center"
        aria-label="Google でログイン"
        :aria-busy="googlePending"
        :disabled="submitting"
        @click="signInWithGoogle"
      >
        <LoadingSpinner v-if="googlePending" />
        <svg
          v-else
          viewBox="0 0 48 48"
          width="18"
          height="18"
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M43.61 24.46c0-1.36-.12-2.67-.35-3.93H24v7.43h11a9.4 9.4 0 0 1-4.08 6.16v5h6.6c3.86-3.56 6.09-8.8 6.09-14.66Z"
          />
          <path
            fill="#34A853"
            d="M24 44c5.51 0 10.13-1.82 13.51-4.88l-6.6-5C29.09 35.34 26.75 36 24 36c-5.32 0-9.82-3.59-11.43-8.42H5.76v5.2A20 20 0 0 0 24 44Z"
          />
          <path
            fill="#FBBC05"
            d="M12.57 27.58a12 12 0 0 1 0-7.16v-5.2H5.76a20 20 0 0 0 0 17.56l6.81-5.2Z"
          />
          <path
            fill="#EA4335"
            d="M24 12c3 0 5.69 1.03 7.81 3.06l5.86-5.86A19.64 19.64 0 0 0 24 4 20 20 0 0 0 5.76 15.22l6.81 5.2C14.18 15.59 18.68 12 24 12Z"
          />
        </svg>
        <span v-if="!googlePending">Google でログイン</span>
      </button>
      <div role="status">
        <p
          v-if="status"
          class="auth-status d-flex align-items-start"
          :class="'auth-status--' + status.tone"
        >
          <span
            class="auth-status-icon d-grid flex-shrink-0 rounded-circle"
            aria-hidden="true"
            >{{ status.tone === "error" ? "!" : "✓" }}</span
          >
          <span>{{ status.message }}</span>
        </p>
      </div>
    </form>

    <button
      v-if="mode === 'login'"
      type="button"
      class="text-button reset-link d-block mx-auto border-0 bg-transparent"
      :disabled="submitting"
      @click="open('reset')"
    >
      パスワードを忘れた方はこちら
    </button>

    <div class="auth-footer position-relative pt-3 text-center">
      <template v-if="mode === 'login'">
        <p>アカウントをお持ちでない方</p>
        <button
          type="button"
          class="btn register-action d-flex w-100 align-items-center justify-content-center"
          :disabled="submitting"
          @click="open('register')"
        >
          新規登録
        </button>
      </template>
      <button
        v-else
        type="button"
        class="text-button border-0 bg-transparent"
        :disabled="submitting"
        @click="open('login')"
      >
        ログインに戻る
      </button>
    </div>
    <nav
      class="auth-legal d-flex flex-wrap justify-content-center gap-2 mt-3"
      aria-label="利用条件と個人情報の取り扱い"
    >
      <RouterLink
        class="text-decoration-none"
        :to="{ name: 'privacy' }"
        target="_blank"
        rel="noopener"
      >
        プライバシーポリシー<span class="visually-hidden"
          >（新しいタブで開きます）</span
        >
      </RouterLink>
      <span aria-hidden="true">｜</span>
      <RouterLink
        class="text-decoration-none"
        :to="{ name: 'terms' }"
        target="_blank"
        rel="noopener"
      >
        利用規約<span class="visually-hidden">（新しいタブで開きます）</span>
      </RouterLink>
    </nav>
  </section>
</template>

<style scoped>
.auth-card {
  max-width: 424px;
  padding: clamp(23px, 3vw, 40px);
  border-radius: 25px;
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
  font-size: 0.86rem;
  line-height: 1.8;
}

.field + .field {
  margin-top: 15px;
}

label {
  margin: 0 0 6px;
  font-size: 0.83rem;
}

input {
  min-height: 48px;
  padding: 10px 13px;
  border: 1px solid #d4e0d5;
  border-radius: 9px;
  background: #fbfcfa;
  color: var(--reloop-ink);
  font-size: 0.88rem;
}

.field-error {
  color: #8d3d32;
  margin: 6px 0 0;
  color: var(--reloop-muted);
  font-size: 0.78rem;
  line-height: 1.5;
}

input[aria-invalid="true"] {
  border-color: #bd6053;
  background: #fff8f6;
  outline-color: #bd6053;
}

.password-field input {
  padding-right: 64px;
}

.password-toggle,
.text-button {
  padding: 4px;
  color: var(--reloop-green);
  font-size: 0.78rem;
  text-underline-offset: 3px;
}

.password-toggle {
  right: 6px;
  width: 36px;
  height: 36px;
  place-items: center;
  transform: translateY(-50%);
}

.text-button:hover {
  text-decoration: underline;
}

.submit,
.google-action,
.register-action {
  min-height: 46px;
}

.submit,
.register-action {
  --bs-btn-padding-y: 9px;
  --bs-btn-padding-x: 17px;
  --bs-btn-border-radius: 9px;
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.submit,
.google-action {
  font-family: "Google Sans", Roboto, Arial, sans-serif;
  font-size: 14px;
}

.submit {
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-bg: var(--reloop-green-hover);
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  margin-top: 21px;
}

.google-action {
  margin-top: 10px;
  padding: 0 12px;
  border: 1px solid #747775;
  background: #fff;
  border-radius: 4px;
  color: #1f1f1f;
}

.google-action:hover {
  background: #f8faff;
}

.google-action:active {
  background: #edf2fc;
}

.reset-link {
  margin-top: 11px;
}

.auth-status {
  gap: 9px;
  margin: 12px 0 0;
  padding: 10px 12px;
  border: 1px solid #d5e6d8;
  border-radius: 10px;
  background: #f2f8f3;
  color: #285439;
  font-size: 0.8rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.auth-status--error {
  border-color: #f0d5cf;
  background: #fff6f3;
  color: #8d3d32;
}

.auth-status-icon {
  place-items: center;
  width: 17px;
  height: 17px;
  margin-top: 1px;
  border: 1px solid currentColor;
  font-size: 0.69rem;
  font-weight: 750;
  line-height: 1;
}

.auth-footer {
  margin-top: 21px;
}

.auth-footer::before {
  position: absolute;
  inset: 0 -12px auto;
  height: 1px;
  background: radial-gradient(
    ellipse 50% 50% at center,
    #c9d7ca 40%,
    transparent 100%
  );
  pointer-events: none;
  content: "";
}

.auth-footer p {
  margin: 0 0 10px;
  color: var(--reloop-muted);
  font-size: 0.78rem;
}

.auth-legal {
  color: var(--reloop-placeholder);
  font-size: 0.78rem;
}

.auth-legal a {
  color: inherit;
}

.register-action {
  --bs-btn-border-color: #bfd5c4;
  --bs-btn-bg: #fff;
  --bs-btn-color: var(--reloop-green);
  --bs-btn-font-size: 0.84rem;
  --bs-btn-hover-border-color: var(--reloop-green);
  --bs-btn-hover-bg: #f0f7ef;
  --bs-btn-hover-color: var(--reloop-green-hover);
  min-height: 43px;
}
</style>
