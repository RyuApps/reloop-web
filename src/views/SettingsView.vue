<script setup>
/**
 * アカウント設定画面
 */
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useStore } from "vuex";

const router = useRouter();
const store = useStore();
const dialog = ref(null);
const loggingOut = ref(false);
const logoutError = ref("");

async function logout() {
  if (loggingOut.value) return;
  loggingOut.value = true;
  logoutError.value = "";
  try {
    await store.dispatch("auth/logout");
    dialog.value.close();
    await router.replace({ name: "home" });
  } catch {
    logoutError.value = "ログアウトできませんでした。再度お試しください。";
  } finally {
    loggingOut.value = false;
  }
}
</script>

<template>
  <div class="settings-page mx-auto">
    <h1>設定</h1>
    <div class="settings-sections d-grid">
      <section
        class="settings-card bg-white"
        aria-labelledby="account-settings"
      >
        <h2 class="m-0" id="account-settings">アカウント</h2>
        <RouterLink
          class="settings-link d-flex align-items-center justify-content-between text-decoration-none"
          :to="{ name: 'member-profile' }"
        >
          <span>
            <strong class="d-block">マイプロフィール</strong>
            <small class="d-block"
              >プロフィール画像やニックネーム、お住まいのエリアを編集します。</small
            >
          </span>
          <span class="link-arrow" aria-hidden="true">›</span>
        </RouterLink>
        <RouterLink
          class="settings-link d-flex align-items-center justify-content-between text-decoration-none"
          :to="{ name: 'home', query: { mode: 'reset' } }"
        >
          <span>
            <strong class="d-block">パスワードの再設定</strong>
            <small class="d-block"
              >登録したメールアドレスで再設定手続きに進みます。</small
            >
          </span>
          <span class="link-arrow" aria-hidden="true">›</span>
        </RouterLink>
      </section>

      <section
        class="settings-card session-card bg-white d-flex align-items-center justify-content-between"
        aria-labelledby="session-settings"
      >
        <div>
          <h2 class="m-0" id="session-settings">ログアウト</h2>
          <p class="muted-text">ログイン画面に戻ります。</p>
        </div>
        <button
          class="secondary-button warning-action btn text-nowrap"
          type="button"
          @click="dialog.showModal()"
        >
          ログアウト
        </button>
      </section>
    </div>

    <dialog
      ref="dialog"
      class="settings-dialog border-0"
      aria-labelledby="dialog-title"
    >
      <h2 class="m-0" id="dialog-title">ログアウトしますか？</h2>
      <p class="muted-text">ログイン画面に戻ります。</p>
      <p v-if="logoutError" role="status">{{ logoutError }}</p>
      <div
        class="dialog-actions d-flex flex-wrap justify-content-end gap-2 mt-3"
      >
        <button
          class="secondary-button btn text-nowrap"
          type="button"
          autofocus
          :disabled="loggingOut"
          @click="dialog.close()"
        >
          キャンセル
        </button>
        <button
          class="confirm-button btn text-nowrap"
          type="button"
          :disabled="loggingOut"
          @click="logout"
        >
          ログアウト
        </button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.settings-page {
  max-width: 800px;
}

h1 {
  margin: 0 0 18px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  font-size: 1.03rem;
  font-weight: 750;
}

.settings-sections {
  gap: 14px;
}

.settings-card {
  padding: clamp(15px, 2.5vw, 24px);
  border-radius: 14px;
}

.settings-link,
.session-card {
  gap: 10px;
}

.settings-link {
  min-height: 56px;
  padding-block: 10px;
  color: var(--reloop-ink);
}

.settings-link:first-of-type {
  margin-top: 10px;
}

.settings-link + .settings-link {
  border-top: 1px solid #e7ede6;
}

.settings-link:hover strong,
.link-arrow {
  color: var(--reloop-green);
}

.settings-link strong {
  font-size: 0.9rem;
}

.settings-link small,
.muted-text {
  margin: 4px 0 0;
  color: var(--reloop-muted);
  font-size: 0.82rem;
}

.secondary-button,
.confirm-button {
  --bs-btn-padding-y: 6px;
  --bs-btn-padding-x: 11px;
  --bs-btn-border-radius: 8px;
  --bs-btn-font-size: 0.84rem;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 38px;
}

.secondary-button {
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-bg: #fff;
  --bs-btn-color: var(--reloop-ink);
  --bs-btn-hover-bg: #f4f7f2;
}

.warning-action {
  --bs-btn-color: #983e39;
}

.settings-dialog {
  width: min(calc(100% - 30px), 420px);
  padding: 20px;
  border-radius: 14px;
  color: var(--reloop-ink);
}

.settings-dialog::backdrop {
  background: #1b332573;
}

.confirm-button {
  --bs-btn-border-color: var(--reloop-green);
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-bg: var(--bs-btn-bg);
}
</style>
