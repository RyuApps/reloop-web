<script setup>
/**
 * 出品完了パネル
 */
import { ref } from "vue";

defineProps({
  titleId: { type: String, required: true },
  heading: { type: String, required: true },
  message: { type: String, required: true },
  itemName: { type: String, required: true },
  images: { type: Array, required: true },
  actionLabel: { type: String, required: true },
  inDialog: { type: Boolean, default: false },
});
defineEmits(["action"]);

const headingElement = ref(null);
defineExpose({
  focusHeading: () => headingElement.value && headingElement.value.focus(),
});
</script>

<template>
  <section
    class="publish-complete"
    :class="{ 'in-dialog': inDialog, 'without-photos': !images.length }"
    :aria-labelledby="titleId"
  >
    <div class="publish-complete__content flex-column justify-content-center">
      <span class="publish-complete__icon" aria-hidden="true">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m5 12 4 4L19 6" />
        </svg>
      </span>
      <component
        :is="inDialog ? 'h2' : 'h1'"
        :id="titleId"
        ref="headingElement"
        class="publish-complete__heading m-0"
        tabindex="-1"
      >
        {{ heading }}
      </component>
      <p class="publish-complete__item">{{ message }}</p>
      <button
        class="publish-complete__action align-items-center justify-content-center"
        type="button"
        :autofocus="inDialog"
        @click="$emit('action')"
      >
        {{ actionLabel }}
        <svg
          v-if="!inDialog"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14m-6-6 6 6-6 6" />
        </svg>
      </button>
    </div>
    <div v-if="images.length" class="publish-complete__photos overflow-hidden">
      <img
        v-for="(photo, index) in images"
        :key="index"
        :src="photo.url"
        :alt="itemName + 'の画像 ' + (index + 1)"
      />
    </div>
  </section>
</template>

<style scoped>
.publish-complete {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.95fr);
  align-items: stretch;
  max-width: 790px;
  margin: clamp(16px, 5vh, 54px) auto 0;
  padding: 10px;
  border-radius: 24px;
  background: #fff;
}

.publish-complete__content {
  display: flex;
  align-items: flex-start;
  min-width: 0;
  padding: clamp(24px, 4vw, 44px);
  container-type: inline-size;
}

.publish-complete__icon {
  display: grid;
  width: 44px;
  height: 44px;
  margin-bottom: 19px;
  place-items: center;
  border-radius: 50%;
  background: #e8f2e9;
  color: var(--reloop-green);
}

.publish-complete__heading {
  color: var(--reloop-ink);
  font-size: clamp(1.2rem, 2.2vw, 1.65rem);
  font-size: clamp(1.2rem, 9cqi, 1.75rem);
  font-weight: 750;
  line-height: 1.35;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.publish-complete__item {
  margin: 12px 0 27px;
  color: var(--reloop-muted);
  font-size: 0.9rem;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.publish-complete__photos {
  position: relative;
  display: grid;
  min-height: 285px;
  place-items: center;
  border-radius: 16px;
  background: radial-gradient(
    ellipse at 75% 20%,
    #f3f6ee 0%,
    #e5eee3 55%,
    #dce9dc 100%
  );
}

.publish-complete__photos > * {
  display: block;
  width: min(67%, 230px);
  aspect-ratio: 1;
  border: 5px solid #fff;
  border-radius: 17px;
  background-color: #f3f6f2;
  box-shadow: 0 12px 22px #1b332526;
  object-fit: cover;
}

.publish-complete__photos > :first-child:not(:only-child) {
  transform: translate(-15%, -4%) rotate(-5deg);
}

.publish-complete__photos > :nth-child(2) {
  position: absolute;
  right: 8%;
  bottom: 12%;
  width: min(35%, 113px);
  border-width: 4px;
  border-radius: 12px;
  transform: rotate(8deg);
}

.publish-complete__action {
  display: inline-flex;
  min-height: 44px;
  gap: 14px;
  padding: 8px 18px;
  border: 0;
  border-radius: 10px;
  background: var(--reloop-green);
  color: #fff;
  font-weight: 650;
}

.publish-complete__action:hover {
  background: var(--reloop-green-hover);
}

.publish-complete.in-dialog {
  margin: 0;
}

.publish-complete.without-photos {
  grid-template-columns: minmax(0, 1fr);
}

@media (max-width: 580px) {
  .publish-complete {
    grid-template-columns: minmax(0, 1fr);
  }

  .publish-complete__content {
    align-items: center;
    text-align: center;
  }

  .publish-complete__photos {
    grid-row: 1;
    min-height: 235px;
  }

  .publish-complete__photos > * {
    width: min(62%, 185px);
  }
}
</style>
