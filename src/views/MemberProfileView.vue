<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useStore } from 'vuex';

import FieldRequirement from '../components/ui/FieldRequirement.vue';
import { useFieldErrors } from '../components/ui/useFieldErrors';
import AvatarCropDialog from '../features/user/components/AvatarCropDialog.vue';
import MemberAvatar from '../features/user/components/MemberAvatar.vue';
import { profileLimits } from '../features/user/profileStore';

const store = useStore();
const profile = computed(() => store.state.user.profile);
const form = reactive({ ...profile.value });
const cropFile = ref(null);
const imagePicker = ref(null);
const imageError = ref('');
const notice = ref('');
const { fieldErrors, showFieldErrors, clearFieldError, resetFieldErrors } = useFieldErrors();
const loading = ref(false);
const loaded = ref(false);
const saving = ref(false);
const uploadingAvatar = ref(false);
const busy = computed(() => loading.value || saving.value || uploadingAvatar.value);
const avatarTypes = ['image/jpeg', 'image/png', 'image/webp'];

const changed = computed(() => ['name', 'area', 'bio'].some((field) => form[field] !== profile.value[field]));

function selectAvatar(event) {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;

  notice.value = '';
  imageError.value = '';
  if (!avatarTypes.includes(file.type) || file.size === 0) {
    imageError.value = 'JPEG、PNG、WebP 形式の画像を選択してください。';
    return;
  }
  cropFile.value = file;
}

function closeCrop() {
  cropFile.value = null;
  focusAvatarPicker();
}

async function focusAvatarPicker() {
  await nextTick();
  if (imagePicker.value) imagePicker.value.focus();
}

async function applyAvatar(image) {
  if (busy.value || !cropFile.value) return;
  cropFile.value = null;
  uploadingAvatar.value = true;
  imageError.value = '';
  notice.value = '';
  try {
    if (await store.dispatch('user/saveAvatar', image)) {
      form.avatar = profile.value.avatar;
      notice.value = 'プロフィール画像を更新しました。';
    }
  } catch {
    imageError.value = 'プロフィール画像を更新できませんでした。再度お試しください。';
  } finally {
    uploadingAvatar.value = false;
    await focusAvatarPicker();
  }
}

function resetForm() {
  resetFieldErrors();
  Object.assign(form, profile.value);
  imageError.value = '';
  notice.value = '';
}

async function loadProfile() {
  loading.value = true;
  notice.value = '';
  try {
    if (await store.dispatch('user/loadProfile')) {
      Object.assign(form, profile.value);
      loaded.value = true;
    }
  } catch {
    notice.value = 'プロフィールを読み込めませんでした。';
  } finally {
    loading.value = false;
  }
}

onMounted(loadProfile);

async function saveProfile(event) {
  if (!loaded.value || busy.value || !changed.value) return;
  const name = form.name.trim();
  const area = form.area.trim();
  const errors = {};
  if (!name) errors.name = 'ニックネームを入力してください。';
  if (!area) errors.area = 'お住まいのエリアを入力してください。';
  if (showFieldErrors(errors, event.currentTarget)) return;

  saving.value = true;
  notice.value = '';
  try {
    if (await store.dispatch('user/saveProfile', { name, area, bio: form.bio.trim() })) {
      Object.assign(form, profile.value);
      imageError.value = '';
      notice.value = 'プロフィールを更新しました。';
    }
  } catch {
    notice.value = 'プロフィールを更新できませんでした。再度お試しください。';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="profile-page">
    <h1>マイプロフィール</h1>
    <form class="profile-form validated-form" novalidate @submit.prevent="saveProfile" @input="notice = ''">
      <section class="profile-card" aria-labelledby="profile-avatar-title">
        <h2 id="profile-avatar-title">プロフィール画像</h2>
        <div class="avatar-row">
          <div class="avatar-picker">
            <MemberAvatar class="profile-preview" :name="form.name" :src="form.avatar"/>
            <label class="avatar-edit">
              <input ref="imagePicker" class="visually-hidden" type="file" :disabled="!loaded || busy" :accept="avatarTypes.join(',')" aria-label="プロフィール画像を変更" aria-describedby="profile-avatar-help" @change="selectAvatar">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/>
                <circle cx="12" cy="13" r="3"/>
              </svg>
            </label>
          </div>
          <p id="profile-avatar-help" class="avatar-help">
            カメラアイコンから、プロフィール画像を変更できます。<br>
            JPEG、PNG、WebP 形式の画像を選択できます。切り抜き後に1MB未満に圧縮して保存します。
          </p>
        </div>
        <p v-if="uploadingAvatar" class="avatar-help" role="status">画像を保存中…</p>
        <p v-if="imageError" class="form-error" role="alert">{{ imageError }}</p>
      </section>

      <section class="profile-card profile-fields" aria-labelledby="profile-info-title">
        <h2 id="profile-info-title">基本情報</h2>
        <label>
          <span class="field-label-with-requirement">ニックネーム<FieldRequirement/></span>
          <input v-model="form.name" @input="clearFieldError('name')"
            :aria-invalid="fieldErrors.name ? true : undefined"
            :aria-describedby="fieldErrors.name ? 'profile-name-error' : undefined" :disabled="!loaded || busy" :maxlength="profileLimits.name" required pattern=".*\S.*" autocomplete="nickname">
          <span v-if="fieldErrors.name" id="profile-name-error" class="form-field-error" role="alert">{{ fieldErrors.name }}</span>
        </label>
        <label>
          <span class="field-label-with-requirement">お住まいのエリア<FieldRequirement/></span>
          <input v-model="form.area" @input="clearFieldError('area')"
            :aria-invalid="fieldErrors.area ? true : undefined"
            :aria-describedby="fieldErrors.area ? 'profile-area-error' : undefined" :disabled="!loaded || busy" :maxlength="profileLimits.area" required pattern=".*\S.*" placeholder="例：世田谷区">
          <span v-if="fieldErrors.area" id="profile-area-error" class="form-field-error" role="alert">{{ fieldErrors.area }}</span>
          <span class="profile-field-help">市区町村まで入力してください。</span>
        </label>
        <label>
          <span class="field-label-with-requirement">自己紹介<FieldRequirement optional/></span>
          <textarea v-model="form.bio" :disabled="!loaded || busy" rows="4" :maxlength="profileLimits.bio" placeholder="趣味やリユースで大切にしていることなど"></textarea>
          <span class="profile-field-help">{{ form.bio.length }} / {{ profileLimits.bio }}</span>
        </label>
      </section>

      <div class="profile-actions">
        <p v-if="loading || notice" class="save-notice" role="status">{{ loading ? '読み込み中…' : notice }}</p>
        <button v-if="!loaded && !loading" type="button" class="secondary-button" @click="loadProfile">再読み込み</button>
        <button type="button" class="secondary-button" :disabled="!loaded || busy || !changed" @click="resetForm">変更を元に戻す</button>
        <button type="submit" class="primary-button" :disabled="!loaded || busy || !changed">{{ saving ? '保存中…' : '変更を保存' }}</button>
      </div>
    </form>
    <AvatarCropDialog v-if="cropFile" :file="cropFile" @crop="applyAvatar" @cancel="closeCrop"/>
  </div>
</template>

<style scoped>
.profile-page {
  max-width: 780px;
  margin-inline: auto;
}

h1 {
  margin: 0 0 18px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}

.profile-form,
.profile-fields {
  display: grid;
  gap: 14px;
}

.profile-card {
  padding: clamp(16px, 2.5vw, 24px);
  border-radius: 14px;
  background: #fff;
}

.profile-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.avatar-row {
  display: grid;
  justify-items: center;
  gap: 8px;
  margin-top: 14px;
  text-align: center;
}

.avatar-picker {
  position: relative;
}

.avatar-edit {
  position: absolute;
  right: -3px;
  bottom: -3px;
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--reloop-green);
  color: #fff;
  cursor: pointer;
}

.avatar-edit:hover {
  background: var(--reloop-green-hover);
}

.avatar-edit:focus-within {
  background: #153b27;
}

.profile-preview {
  --member-avatar-size: 76px;
  font-size: 1.4rem;
}

.avatar-help,
.profile-field-help,
.save-notice {
  margin: 5px 0 0;
  color: var(--reloop-muted);
  font-size: .8rem;
  font-weight: 400;
}

.profile-fields label {
  display: grid;
  gap: 5px;
  color: var(--reloop-ink);
  font-size: .87rem;
  font-weight: 650;
}

.profile-fields input,
.profile-fields textarea {
  width: 100%;
  min-height: 44px;
  padding: 8px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 9px;
  background: #fff;
  color: var(--reloop-ink);
  font-weight: 400;
}

.profile-fields textarea {
  resize: vertical;
}

.profile-field-help {
  margin: 0;
}

.profile-actions {
  justify-content: flex-end;
}

.save-notice {
  margin: 0 auto 0 0;
  color: var(--reloop-green);
}

.primary-button,
.secondary-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  padding: 6px 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-green);
  font-size: .85rem;
}

.primary-button {
  border-color: var(--reloop-green);
  background: var(--reloop-green);
  color: #fff;
}

.secondary-button:enabled:hover {
  background: #edf5eb;
}

button:disabled {
  opacity: .55;
}

.form-error {
  margin: 9px 0 0;
  color: #983e39;
  font-size: .85rem;
}
</style>
