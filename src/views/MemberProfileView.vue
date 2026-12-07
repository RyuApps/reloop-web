<script setup>
/**
 * 本人のプロフィール編集画面
 */
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { useStore } from "vuex";

import FieldRequirement from "../components/FieldRequirement.vue";
import LoadingSpinner from "../components/LoadingSpinner.vue";
import { useFieldErrors } from "../composables/useFieldErrors";
import AvatarCropDialog from "../features/user/components/AvatarCropDialog.vue";
import MemberAvatar from "../features/user/components/MemberAvatar.vue";
import { profileLimits } from "../features/user/profileStore";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const store = useStore();
const profile = computed(() => store.state.user.profile);
const form = reactive({ ...profile.value });
const cropFile = ref(null);
const imagePicker = ref(null);
const toast = ref(null);
const { fieldErrors, showFieldErrors, clearFieldError, resetFieldErrors } =
  useFieldErrors();
const loading = ref(true);
const loaded = ref(false);
const saving = ref(false);
const uploadingAvatar = ref(false);
const busy = computed(
  () => loading.value || saving.value || uploadingAvatar.value,
);
const avatarTypes = ["image/jpeg", "image/png", "image/webp"];

const changed = computed(() =>
  ["name", "area", "bio"].some((field) => form[field] !== profile.value[field]),
);

watch(toast, (current, previous, onCleanup) => {
  if (!current) return;
  const timeout = window.setTimeout(() => {
    toast.value = null;
  }, 5500);
  onCleanup(() => window.clearTimeout(timeout));
});

function clearNotices() {
  toast.value = null;
}

function selectAvatar(event) {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;

  clearNotices();
  if (!avatarTypes.includes(file.type) || file.size === 0) {
    toast.value = {
      message: "JPEG、PNG、WebP 形式の画像を選択してください。",
      error: true,
    };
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
  clearNotices();
  try {
    if (await store.dispatch("user/saveAvatar", image)) {
      form.avatar = profile.value.avatar;
      toast.value = { message: "プロフィール画像を更新しました。" };
    }
  } catch {
    toast.value = {
      message: "プロフィール画像を更新できませんでした。再度お試しください。",
      error: true,
    };
  } finally {
    uploadingAvatar.value = false;
    await focusAvatarPicker();
  }
}

function resetForm() {
  resetFieldErrors();
  Object.assign(form, profile.value);
  clearNotices();
}

async function loadProfile() {
  loading.value = true;
  clearNotices();
  try {
    if (await store.dispatch("user/loadProfile")) {
      Object.assign(form, profile.value);
      loaded.value = true;
    }
  } catch {
    showPageLoadError("プロフィールを読み込めませんでした");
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
  if (!name) errors.name = "ニックネームを入力してください。";
  if (!area) errors.area = "お住まいのエリアを入力してください。";
  if (showFieldErrors(errors, event.currentTarget)) return;

  saving.value = true;
  clearNotices();
  try {
    if (
      await store.dispatch("user/saveProfile", {
        name,
        area,
        bio: form.bio.trim(),
      })
    ) {
      Object.assign(form, profile.value);
      toast.value = { message: "プロフィールを更新しました。" };
    }
  } catch {
    toast.value = {
      message: "プロフィールを更新できませんでした。再度お試しください。",
      error: true,
    };
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="profile-page mx-auto">
    <h1>マイプロフィール</h1>
    <template v-if="loading">
      <span class="visually-hidden" role="status"
        >プロフィールを読み込み中…</span
      >
      <div class="profile-form profile-skeleton d-grid" aria-hidden="true">
        <div class="profile-card bg-white">
          <span class="skeleton-heading" />
          <div class="avatar-row d-grid gap-2 text-center">
            <span class="skeleton-avatar rounded-circle" />
            <span class="skeleton-avatar-help" />
          </div>
        </div>
        <div class="profile-card profile-fields bg-white d-grid">
          <span class="skeleton-heading" />
          <div v-for="field in 3" :key="field" class="skeleton-field d-grid">
            <span class="skeleton-label" />
            <span
              class="skeleton-input"
              :class="{ 'skeleton-textarea': field === 3 }"
            />
            <span
              v-if="field === 2"
              class="skeleton-label skeleton-field-help"
            />
          </div>
        </div>
        <div
          class="profile-actions d-flex flex-wrap align-items-center justify-content-end"
        >
          <span class="skeleton-button" />
          <span class="skeleton-button" />
        </div>
      </div>
    </template>
    <form
      v-else
      class="profile-form validated-form d-grid"
      novalidate
      @submit.prevent="saveProfile"
      @input="clearNotices"
    >
      <section
        class="profile-card bg-white"
        aria-labelledby="profile-avatar-title"
      >
        <h2 class="m-0 fw-bold" id="profile-avatar-title">プロフィール画像</h2>
        <div class="avatar-row d-grid gap-2 text-center">
          <div class="avatar-picker position-relative">
            <MemberAvatar
              class="profile-preview"
              :name="form.name"
              :src="form.avatar"
            />
            <label class="avatar-edit position-absolute d-grid rounded-circle">
              <input
                ref="imagePicker"
                class="visually-hidden"
                type="file"
                :disabled="!loaded || busy"
                :accept="avatarTypes.join(',')"
                aria-label="プロフィール画像を変更"
                aria-describedby="profile-avatar-help"
                @change="selectAvatar"
              />
              <LoadingSpinner v-if="uploadingAvatar" />
              <svg
                v-else
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path
                  d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"
                />
                <circle cx="12" cy="13" r="3" />
              </svg>
            </label>
          </div>
          <p id="profile-avatar-help" class="avatar-help fw-normal">
            カメラアイコンから、プロフィール画像を変更できます。
          </p>
        </div>
        <span v-if="uploadingAvatar" class="visually-hidden" role="status"
          >画像を保存中…</span
        >
      </section>

      <section
        class="profile-card profile-fields bg-white d-grid"
        aria-labelledby="profile-info-title"
      >
        <h2 class="m-0 fw-bold" id="profile-info-title">基本情報</h2>
        <label class="d-grid">
          <span class="field-label-with-requirement"
            >ニックネーム<FieldRequirement />
          </span>
          <input
            class="w-100 fw-normal"
            v-model="form.name"
            @input="clearFieldError('name')"
            :aria-invalid="fieldErrors.name ? true : undefined"
            :aria-describedby="
              fieldErrors.name ? 'profile-name-error' : undefined
            "
            :disabled="!loaded || busy"
            :maxlength="profileLimits.name"
            required
            pattern=".*\S.*"
            autocomplete="nickname"
          />
          <span
            v-if="fieldErrors.name"
            id="profile-name-error"
            class="form-field-error"
            role="alert"
            >{{ fieldErrors.name }}</span
          >
        </label>
        <label class="d-grid">
          <span class="field-label-with-requirement"
            >お住まいのエリア<FieldRequirement />
          </span>
          <input
            class="w-100 fw-normal"
            v-model="form.area"
            @input="clearFieldError('area')"
            :aria-invalid="fieldErrors.area ? true : undefined"
            :aria-describedby="
              fieldErrors.area ? 'profile-area-error' : undefined
            "
            :disabled="!loaded || busy"
            :maxlength="profileLimits.area"
            required
            pattern=".*\S.*"
            placeholder="例：世田谷区"
          />
          <span
            v-if="fieldErrors.area"
            id="profile-area-error"
            class="form-field-error"
            role="alert"
            >{{ fieldErrors.area }}</span
          >
          <span class="profile-field-help m-0 fw-normal"
            >市区町村まで入力してください。</span
          >
        </label>
        <label class="d-grid">
          <span class="field-label-with-requirement"
            >自己紹介<FieldRequirement optional />
          </span>
          <textarea
            class="w-100 fw-normal"
            v-model="form.bio"
            :disabled="!loaded || busy"
            rows="4"
            :maxlength="profileLimits.bio"
            placeholder="趣味やリユースで大切にしていることなど"
          ></textarea>
        </label>
      </section>

      <div
        class="profile-actions d-flex flex-wrap align-items-center justify-content-end"
      >
        <button
          type="button"
          class="secondary-button btn d-inline-flex align-items-center"
          :disabled="!loaded || busy || !changed"
          @click="resetForm"
        >
          変更を元に戻す
        </button>
        <button
          type="submit"
          class="primary-button profile-save-button btn d-inline-flex align-items-center position-relative"
          :disabled="!loaded || busy || !changed"
          :aria-busy="saving"
          aria-label="変更を保存する"
        >
          <span :class="{ invisible: saving }">変更を保存する</span>
          <LoadingSpinner
            v-if="saving"
            class="profile-save-spinner position-absolute m-auto"
          />
        </button>
      </div>
    </form>
    <div
      class="profile-toast-region position-fixed pe-none"
      role="status"
      aria-atomic="true"
    >
      <Transition name="profile-toast">
        <div
          v-if="toast"
          class="profile-toast d-flex align-items-center bg-white"
          :class="{ 'profile-toast-error': toast.error }"
        >
          <span
            class="profile-toast-icon d-grid flex-shrink-0 rounded-circle"
            aria-hidden="true"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path v-if="toast.error" d="M10 5v5m0 4h.01" />
              <path v-else d="m5 10 3 3 7-7" />
            </svg>
          </span>
          <span>{{ toast.message }}</span>
        </div>
      </Transition>
    </div>
    <AvatarCropDialog
      v-if="cropFile"
      :file="cropFile"
      @crop="applyAvatar"
      @cancel="closeCrop"
    />
  </div>
</template>

<style scoped>
.profile-page {
  max-width: 780px;
}

h1 {
  margin: 0 0 18px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  font-size: 1.05rem;
}

.profile-form,
.profile-fields {
  gap: 14px;
}

.profile-card {
  padding: clamp(16px, 2.5vw, 24px);
  border-radius: 14px;
}

.profile-actions {
  gap: 10px;
}

.avatar-row {
  justify-items: center;
  margin-top: 14px;
}

.avatar-edit {
  right: -3px;
  bottom: -3px;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 2px solid #fff;
  background: var(--reloop-green);
  color: #fff;
  cursor: pointer;
}

.avatar-edit:hover {
  background: var(--reloop-green-hover);
}

.avatar-edit:has(input:focus-visible) {
  outline: 2px solid var(--reloop-green);
  outline-offset: 2px;
}

.profile-preview {
  --member-avatar-size: 76px;
  font-size: 1.4rem;
}

.avatar-help,
.profile-field-help {
  color: var(--reloop-muted);
  font-size: 0.8rem;
}

.profile-fields label {
  gap: 5px;
  color: var(--reloop-ink);
  font-size: 0.87rem;
  font-weight: 650;
}

.profile-fields input,
.profile-fields textarea {
  min-height: 44px;
  padding: 8px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 9px;
  background: #fff;
  color: var(--reloop-ink);
}

.profile-fields textarea {
  resize: vertical;
}

.profile-skeleton span {
  display: block;
  border-radius: 7px;
  background: #e8efe7;
}

.skeleton-heading {
  width: 128px;
  height: 21px;
}

.profile-skeleton .skeleton-avatar {
  width: 76px;
  height: 76px;
}

.skeleton-avatar-help {
  width: min(72%, 300px);
  height: 14px;
  margin-block: 5px;
}

.skeleton-field {
  gap: 5px;
}

.skeleton-label {
  width: 100px;
  height: 17px;
}

.skeleton-input {
  height: 44px;
}

.skeleton-textarea {
  height: 100px;
}

.skeleton-field-help {
  width: 160px;
}

.skeleton-button {
  width: 104px;
  height: 40px;
}

.profile-save-spinner {
  inset: 0;
}

.profile-toast-region {
  z-index: 1000;
  inset-block-end: max(24px, env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 40px);
}

.profile-toast {
  gap: 10px;
  padding: 10px 15px 10px 10px;
  border: 1px solid #d7e6d9;
  border-radius: 12px;
  box-shadow: 0 8px 24px #183d2521;
  color: var(--reloop-ink);
  font-size: 0.86rem;
  font-weight: 650;
}

.profile-toast-enter-active {
  transition: transform 0.26s cubic-bezier(0.2, 0.75, 0.3, 1),
    opacity 0.2s ease-out;
}

.profile-toast-leave-active {
  transition: transform 0.2s ease-in, opacity 0.18s ease-in;
}

.profile-toast-enter-from,
.profile-toast-leave-to {
  transform: translateY(14px);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .profile-toast-enter-active,
  .profile-toast-leave-active {
    transition: none;
  }
}

.profile-toast-icon {
  place-items: center;
  width: 28px;
  height: 28px;
  background: #e7f1e7;
  color: var(--reloop-green);
}

.profile-toast-error .profile-toast-icon {
  background: #fce9e9;
  color: var(--reloop-required);
}

.primary-button,
.secondary-button {
  --bs-btn-padding-y: 6px;
  --bs-btn-padding-x: 12px;
  --bs-btn-border-radius: 8px;
  --bs-btn-font-size: 0.85rem;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-disabled-opacity: 0.55;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 40px;
}

.primary-button {
  --bs-btn-border-color: var(--reloop-green);
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-bg: var(--bs-btn-bg);
}

.secondary-button {
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-bg: #fff;
  --bs-btn-color: var(--reloop-green);
  --bs-btn-hover-bg: #edf5eb;
}
</style>
