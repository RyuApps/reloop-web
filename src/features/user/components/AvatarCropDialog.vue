<script setup>
/**
 * プロフィール画像の切り抜きダイアログ
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import { compressJpeg } from "../../../utils/compressJpeg";

const props = defineProps({ file: { type: File, required: true } });
const emit = defineEmits(["cancel", "crop"]);

const dialog = ref(null);
const image = ref(null);
const ready = ref(false);
const error = ref("");
const compressing = ref(false);
const imageUrl = URL.createObjectURL(props.file);
let cropper;

onMounted(() => {
  dialog.value.showModal();
  cropper = new Cropper(image.value, {
    aspectRatio: 1,
    viewMode: 1,
    dragMode: "move",
    autoCropArea: 1,
    guides: false,
    center: false,
    highlight: false,
    background: false,
    cropBoxMovable: true,
    cropBoxResizable: true,
    toggleDragModeOnDblclick: false,
    minCropBoxWidth: 80,
    minCropBoxHeight: 80,
    ready() {
      ready.value = true;
    },
  });
});

onBeforeUnmount(() => {
  if (cropper) cropper.destroy();
  if (dialog.value && dialog.value.open) dialog.value.close();
  URL.revokeObjectURL(imageUrl);
});

async function applyCrop() {
  if (!ready.value || compressing.value) return;
  compressing.value = true;
  error.value = "";
  try {
    const canvas = cropper.getCroppedCanvas({
      width: 512,
      height: 512,
      fillColor: "#fff",
      maxWidth: 512,
      maxHeight: 512,
      imageSmoothingQuality: "high",
    });
    if (!canvas || !canvas.width || !canvas.height) {
      error.value = "画像を切り抜けませんでした。";
      return;
    }
    emit("crop", await compressJpeg(canvas));
  } catch {
    error.value =
      "画像を1MB未満に圧縮できませんでした。別の画像を選択してください。";
  } finally {
    compressing.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="crop-dialog"
    aria-labelledby="crop-title"
    @cancel.prevent="!compressing && $emit('cancel')"
  >
    <h2 id="crop-title">プロフィール画像を調整</h2>
    <p class="crop-help">
      画像や枠をドラッグして、切り抜く範囲を調整してください。
    </p>

    <div class="crop-stage overflow-hidden">
      <img
        ref="image"
        :src="imageUrl"
        alt="切り抜く画像"
        @error="error = '画像を読み込めませんでした。'"
      />
    </div>

    <p v-if="error" class="crop-error" role="alert">{{ error }}</p>
    <div class="crop-actions d-flex flex-wrap gap-2 justify-content-end">
      <button
        type="button"
        class="btn crop-button"
        autofocus
        :disabled="compressing"
        @click="$emit('cancel')"
      >
        キャンセル
      </button>
      <button
        type="button"
        class="btn crop-button apply-button"
        :disabled="!ready || compressing"
        @click="applyCrop"
        :aria-busy="compressing"
      >
        <LoadingButtonContent :loading="compressing"
          >切り抜きを適用</LoadingButtonContent
        >
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.crop-dialog {
  width: min(calc(100% - 28px), 580px);
  max-height: calc(100dvh - 28px);
  padding: clamp(16px, 4vw, 25px);
  border: 0;
  border-radius: 16px;
  color: var(--reloop-ink);
}

.crop-dialog::backdrop {
  background: #1b332580;
}

h2 {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 750;
}

.crop-help,
.crop-error {
  margin: 8px 0 14px;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.crop-error {
  color: #983e39;
}

.crop-stage {
  height: clamp(180px, 48vh, 400px);
  border-radius: 9px;
  background: #e8efe5;
}

.crop-stage img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  margin-inline: auto;
}

.crop-stage :deep(.cropper-view-box) {
  outline-color: var(--reloop-green);
}

.crop-stage :deep(.cropper-line),
.crop-stage :deep(.cropper-point) {
  background: var(--reloop-green);
}

.crop-actions {
  margin-top: 12px;
}

.crop-button {
  --bs-btn-padding-y: 6px;
  --bs-btn-padding-x: 11px;
  --bs-btn-border-radius: 8px;
  --bs-btn-font-size: 0.85rem;
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-bg: #fff;
  --bs-btn-color: var(--reloop-ink);
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--bs-btn-bg);
  --bs-btn-hover-border-color: var(--bs-btn-border-color);
  --bs-btn-active-color: var(--bs-btn-color);
  --bs-btn-active-bg: var(--bs-btn-bg);
  --bs-btn-active-border-color: var(--bs-btn-border-color);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-border-color: var(--bs-btn-border-color);
  --bs-btn-disabled-opacity: 0.55;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-width: 36px;
  min-height: 38px;
}

.apply-button {
  --bs-btn-border-color: var(--reloop-green);
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
}
</style>
