<script setup>
/**
 * ヘルプセンター画面
 */
import { computed, ref } from "vue";

import TradeFlow from "../features/help/components/TradeFlow.vue";
import { helpTopics } from "../features/help/helpTopics";

const keyword = ref("");
const searchTerms = computed(() => {
  const value = normalize(keyword.value);
  return value ? value.split(/\s+/) : [];
});

function normalize(value) {
  return value.normalize("NFKC").trim().toLocaleLowerCase("ja");
}

const visibleTopics = computed(() => {
  if (!searchTerms.value.length) return helpTopics;

  return helpTopics
    .map((topic) => ({
      ...topic,
      articles: topic.articles.filter(({ question, answer }) => {
        const text = normalize([topic.title, question, answer].join(" "));
        return searchTerms.value.every((term) => text.includes(term));
      }),
    }))
    .filter(({ articles }) => articles.length);
});
const matchCount = computed(() =>
  visibleTopics.value.reduce(
    (count, topic) => count + topic.articles.length,
    0,
  ),
);
</script>

<template>
  <div class="help-center mx-auto">
    <header class="help-header mb-3">
      <h1 class="m-0">ヘルプセンター</h1>
      <p>ReLoopのご利用に関する疑問やお困りごとを解決します。</p>
      <label class="search-field d-flex align-items-center bg-white">
        <svg
          class="flex-shrink-0"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="6" />
          <path d="m15 15 5 5" />
        </svg>
        <input
          class="w-100 p-0 border-0 bg-transparent"
          v-model="keyword"
          type="search"
          aria-label="キーワードで検索"
          placeholder="キーワードで検索"
        />
      </label>
    </header>

    <TradeFlow v-if="!searchTerms.length" />

    <p v-if="searchTerms.length" class="result-count" role="status">
      検索結果 {{ matchCount }}件
    </p>

    <div v-if="visibleTopics.length" class="topic-grid d-grid">
      <section
        v-for="topic in visibleTopics"
        :key="topic.id"
        class="topic-card bg-white"
        :aria-labelledby="'help-' + topic.id"
      >
        <h2 class="m-0 mb-2" :id="'help-' + topic.id">{{ topic.title }}</h2>
        <details
          v-for="article in topic.articles"
          :key="article.question"
          :open="searchTerms.length ? true : undefined"
        >
          <summary class="py-2">{{ article.question }}</summary>
          <p>{{ article.answer }}</p>
        </details>
      </section>
    </div>

    <p v-else class="empty-results bg-white">
      一致する質問が見つかりませんでした。別のキーワードで検索してください。
    </p>
  </div>
</template>

<style scoped>
.help-center {
  max-width: 980px;
}

.help-header {
  padding: clamp(16px, 3vw, 28px);
  border-radius: 16px;
  background: #e8f1e5;
}

h1 {
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.help-header p {
  margin: 8px 0 14px;
  color: var(--reloop-muted);
}

.search-field {
  max-width: 520px;
  gap: 9px;
  padding-inline: 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 11px;
  color: var(--reloop-muted);
}

.search-field:focus-within {
  border-color: var(--reloop-green);
  box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.search-field input {
  min-width: 0;
  min-height: 44px;
  color: var(--reloop-ink);
}

.search-field input:focus-visible {
  outline: 0;
}

.result-count {
  margin: 0 0 10px;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

.topic-grid {
  gap: 12px;
}

.topic-card,
.empty-results {
  padding: clamp(15px, 2.5vw, 21px);
  border-radius: 13px;
}

h2 {
  color: var(--reloop-green);
  font-size: 1.04rem;
  font-weight: 750;
}

details + details {
  border-top: 1px solid #e7ede6;
}

summary {
  color: var(--reloop-ink);
  font-size: 0.89rem;
  font-weight: 650;
  cursor: pointer;
}

summary::marker {
  color: var(--reloop-green);
}

details p,
.empty-results {
  color: var(--reloop-muted);
  font-size: 0.86rem;
  line-height: 1.7;
}

details p {
  margin: 0 0 10px;
}
</style>
