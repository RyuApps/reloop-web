<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useStore } from 'vuex';

const router = useRouter();
const store = useStore();
const dialog = ref(null);
const loggingOut = ref(false);
const logoutError = ref('');

async function logout() {
  if (loggingOut.value) return;
  loggingOut.value = true;
  logoutError.value = '';
  try {
    await store.dispatch('auth/logout');
    dialog.value.close();
    await router.replace({ name: 'home' });
  } catch {
    logoutError.value = 'ログアウトできませんでした。再度お試しください。';
  } finally {
    loggingOut.value = false;
  }
}
</script>

<template>
  <div class="settings-page">
    <h1>設定</h1>
    <div class="settings-sections">
      <section class="settings-card" aria-labelledby="account-settings">
        <h2 id="account-settings">アカウント</h2>
        <RouterLink class="settings-link" :to="{ name: 'member-profile' }">
          <span><strong>マイプロフィール</strong><small>プロフィール画像やニックネーム、お住まいのエリアを編集します。</small></span>
          <span class="link-arrow" aria-hidden="true">›</span>
        </RouterLink>
        <RouterLink class="settings-link" :to="{ name: 'home', query: { mode: 'reset' } }">
          <span><strong>パスワードの再設定</strong><small>登録したメールアドレスで再設定手続きに進みます。</small></span>
          <span class="link-arrow" aria-hidden="true">›</span>
        </RouterLink>
      </section>

      <section class="settings-card session-card" aria-labelledby="session-settings">
        <div>
          <h2 id="session-settings">ログアウト</h2>
          <p class="muted-text">ログイン画面に戻ります。</p>
        </div>
        <button class="secondary-button warning-action" type="button" @click="dialog.showModal()">
          ログアウト
        </button>
      </section>
    </div>

    <dialog ref="dialog" class="settings-dialog" aria-labelledby="dialog-title">
      <h2 id="dialog-title">ログアウトしますか？</h2>
      <p class="muted-text">ログイン画面に戻ります。</p>
      <p v-if="logoutError" role="status">{{ logoutError }}</p>
      <div class="dialog-actions">
        <button class="secondary-button" type="button" autofocus :disabled="loggingOut" @click="dialog.close()">キャンセル</button>
        <button class="confirm-button" type="button" :disabled="loggingOut" @click="logout">ログアウト</button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.settings-page {
  max-width: 800px;
  margin-inline: auto;
}

h1 {
  margin: 0 0 18px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 750;
}

.settings-sections {
  display: grid;
  gap: 14px;
}

.settings-card {
  padding: clamp(15px, 2.5vw, 24px);
  border-radius: 14px;
  background: #fff;
}

.settings-link,
.session-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.settings-link {
  min-height: 56px;
  padding-block: 10px;
  color: var(--reloop-ink);
  text-decoration: none;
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

.settings-link strong,
.settings-link small {
  display: block;
}

.settings-link strong {
  font-size: .9rem;
}

.settings-link small,
.muted-text {
  margin: 4px 0 0;
  color: var(--reloop-muted);
  font-size: .82rem;
}

.secondary-button,
.confirm-button {
  min-height: 38px;
  padding: 6px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-ink);
  font-size: .84rem;
  white-space: nowrap;
}

.secondary-button:hover {
  background: #f4f7f2;
}

.warning-action {
  color: #983e39;
}

.settings-dialog {
  width: min(calc(100% - 30px), 420px);
  padding: 20px;
  border: 0;
  border-radius: 14px;
  color: var(--reloop-ink);
}

.settings-dialog::backdrop {
  background: #1b332573;
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.confirm-button {
  border-color: var(--reloop-green);
  background: var(--reloop-green);
  color: #fff;
}
</style>
