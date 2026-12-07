<script setup>
/**
 * プライバシーポリシーと利用規約の公開画面
 */
import { computed } from "vue";

import { legalContact, legalDocuments } from "../features/legal/legalDocuments";

const props = defineProps({
  documentType: { type: String, required: true },
});

const legalDocument = computed(() => legalDocuments[props.documentType]);
</script>

<template>
  <div class="legal-page mx-auto">
    <RouterLink class="back-link text-decoration-none" :to="{ name: 'home' }">
      <span aria-hidden="true">←</span> ホームに戻る
    </RouterLink>

    <article class="legal-document bg-white" aria-labelledby="legal-title">
      <header class="mb-4">
        <h1 id="legal-title" class="mb-3">{{ legalDocument.title }}</h1>
        <p class="mb-0">{{ legalDocument.introduction }}</p>
      </header>

      <section
        v-for="section in legalDocument.sections"
        :key="section.title"
        class="legal-section"
      >
        <h2 class="mb-2">{{ section.title }}</h2>
        <p
          v-for="paragraph in section.paragraphs"
          :key="paragraph"
          class="mb-2"
        >
          {{ paragraph }}
        </p>
      </section>

      <section class="legal-section">
        <h2 class="mb-2">運営者・お問い合わせ</h2>
        <p class="mb-2">運営者：{{ legalContact.operator }}</p>
        <p class="mb-0">
          <a :href="'mailto:' + legalContact.email">{{ legalContact.email }}</a>
        </p>
      </section>
    </article>
  </div>
</template>

<style scoped>
.legal-page {
  max-width: 820px;
  padding: clamp(20px, 5vw, 48px) clamp(16px, 4vw, 32px);
}

.back-link,
.legal-document a {
  color: var(--reloop-green);
}

.legal-document {
  margin-top: 14px;
  padding: clamp(20px, 5vw, 42px);
  border-radius: 16px;
}

h1 {
  font-size: clamp(1.5rem, 4vw, 2rem);
  font-weight: 750;
}

h2 {
  font-size: 1.1rem;
  font-weight: 700;
}

p {
  color: var(--reloop-muted);
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.legal-section {
  padding-top: 16px;
  margin-top: 16px;
  border-top: 1px solid #e7ede6;
}
</style>
