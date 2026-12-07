<script setup>
/**
 * 取引管理一覧画面
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useStore } from "vuex";

import { itemTransactionsApi } from "../api/itemTransactions";
import { metadataApi } from "../api/metadata";
import TransactionListCard from "../features/transaction/components/TransactionListCard.vue";
import { itemTransactionView } from "../features/transaction/itemTransactionView";

import { usePageLoadError } from "../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const sections = ref([]);
const sectionsStatus = ref("loading");
const route = useRoute();
const router = useRouter();
const store = useStore();
const section = computed(
  () =>
    sections.value.find(({ id }) => id === route.query.view) ||
    sections.value[0],
);
const page = computed(() => {
  const value = Number(route.query.page);
  return Number.isSafeInteger(value) && value > 0 ? value : 1;
});
const transactions = ref([]);
const totalPages = ref(0);
const totalElements = ref(0);
const status = ref("loading");
let version = 0;

function selectPage(sectionId, pageNumber = 1) {
  router.replace({
    query: {
      view: sectionId === sections.value[0].id ? undefined : sectionId,
      page: pageNumber > 1 ? pageNumber : undefined,
    },
  });
}

async function loadTransactions() {
  const current = ++version;
  const uid = store.state.auth.firebaseUid;
  if (!section.value) return;
  const sectionId = section.value.id;
  const requestedPage = page.value;
  const isCurrent = () =>
    current === version &&
    uid === store.state.auth.firebaseUid &&
    sectionId === section.value.id &&
    requestedPage === page.value;
  transactions.value = [];
  status.value = "loading";
  if (!uid) return;

  try {
    const result = await itemTransactionsApi.list(
      sectionId,
      requestedPage,
      uid,
    );
    if (!isCurrent()) return;
    if (
      !result ||
      !Array.isArray(result.items) ||
      !Number.isSafeInteger(result.totalPages) ||
      !Number.isSafeInteger(result.totalElements)
    )
      throw new Error("取引一覧の応答形式が不正です。");
    if (requestedPage > Math.max(1, result.totalPages)) {
      selectPage(sectionId, Math.max(1, result.totalPages));
      return;
    }
    transactions.value = result.items.map(itemTransactionView);
    totalPages.value = result.totalPages;
    totalElements.value = result.totalElements;
    status.value = "ready";
  } catch {
    if (isCurrent()) {
      showPageLoadError("取引一覧を読み込めませんでした");
      status.value = "error";
    }
  }
}

async function loadSections() {
  sectionsStatus.value = "loading";
  try {
    const options = await metadataApi.listTransactionSections();
    if (
      !Array.isArray(options) ||
      !options.length ||
      options.some(
        (option) =>
          !option ||
          typeof option.id !== "string" ||
          !option.id ||
          typeof option.label !== "string" ||
          !option.label,
      )
    )
      throw new Error("取引一覧区分の応答形式が不正です。");
    sections.value = options;
    sectionsStatus.value = "ready";
  } catch {
    if (!sections.value.length)
      showPageLoadError("取引の絞り込みを読み込めませんでした");
    sectionsStatus.value = "error";
  }
}

onMounted(loadSections);
watch([section, page, () => store.state.auth.firebaseUid], loadTransactions, {
  immediate: true,
});
onBeforeUnmount(() => {
  version++;
});
</script>

<template>
  <div class="transaction-list mx-auto">
    <h1>取引管理</h1>

    <div
      v-if="sectionsStatus === 'loading'"
      class="transaction-sections d-flex flex-wrap gap-2"
      aria-hidden="true"
    >
      <span
        v-for="tab in 4"
        :key="tab"
        class="section-placeholder rounded-pill"
      />
    </div>
    <div
      v-else-if="sectionsStatus === 'ready'"
      class="transaction-sections d-flex flex-wrap gap-2"
      role="group"
      aria-label="取引の表示"
    >
      <button
        v-for="option in sections"
        :key="option.id"
        class="btn transaction-section rounded-pill"
        :class="{ active: section.id === option.id }"
        type="button"
        :aria-pressed="section.id === option.id"
        @click="selectPage(option.id)"
      >
        {{ option.label }}
      </button>
    </div>

    <section
      v-if="sectionsStatus !== 'error'"
      aria-labelledby="transaction-results"
      :aria-busy="status === 'loading'"
    >
      <h2
        id="transaction-results"
        class="results-heading d-flex align-items-center gap-2"
      >
        {{ section ? section.label : "取引一覧" }}
        <span v-if="status === 'ready'" role="status"
          >{{ totalElements }}件</span
        >
      </h2>
      <template v-if="status === 'loading'">
        <span class="visually-hidden" role="status">取引を読み込み中…</span>
        <div class="transaction-results d-grid" aria-hidden="true">
          <div
            v-for="row in 3"
            :key="row"
            class="transaction-skeleton d-grid align-items-center gap-3 bg-white"
          >
            <span />
            <div>
              <span />
              <span />
            </div>
          </div>
        </div>
      </template>
      <div
        v-else-if="status === 'ready' && transactions.length"
        class="transaction-results d-grid"
      >
        <TransactionListCard
          v-for="transaction in transactions"
          :key="transaction.id"
          :transaction="transaction"
          :item="transaction.item"
          :return-query="{ view: section.id, page: $route.query.page }"
        />
      </div>
      <p
        v-else-if="status === 'ready'"
        class="empty-transactions m-0 px-3 text-center bg-white"
      >
        該当する取引はありません。
      </p>

      <nav
        v-if="section && status === 'ready' && totalPages > 1"
        class="transaction-pagination d-flex justify-content-center align-items-center"
        aria-label="取引一覧のページ"
      >
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="page <= 1"
          @click="selectPage(section.id, page - 1)"
        >
          前へ
        </button>
        <span>{{ page }} / {{ totalPages }}ページ</span>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="page >= totalPages"
          @click="selectPage(section.id, page + 1)"
        >
          次へ
        </button>
      </nav>
    </section>
  </div>
</template>

<style scoped>
.transaction-list {
  max-width: 980px;
}

h1 {
  margin: 0 0 20px;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

.transaction-sections {
  margin-bottom: 20px;
}

.section-placeholder {
  width: 82px;
  height: 40px;
  background: #e8efe7;
}

.transaction-section {
  --bs-btn-padding-y: 7px;
  --bs-btn-padding-x: 13px;
  --bs-btn-font-size: 0.86rem;
  --bs-btn-color: var(--reloop-muted);
  --bs-btn-bg: #fff;
  --bs-btn-border-color: var(--reloop-control-border);
  --bs-btn-hover-color: var(--reloop-green);
  --bs-btn-hover-bg: #f3f6f1;
  --bs-btn-hover-border-color: #c9ddc9;
  --bs-btn-active-color: var(--reloop-green);
  --bs-btn-active-bg: #e5f0e2;
  --bs-btn-active-border-color: #c9ddc9;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 40px;
}

.transaction-section.active {
  font-weight: 650;
}

.results-heading {
  margin: 0 0 12px;
  font-size: 1.12rem;
  font-weight: 750;
}

.results-heading span {
  color: var(--reloop-muted);
  font-size: 0.8rem;
  font-weight: 400;
}

.transaction-results {
  gap: 10px;
}

.transaction-skeleton {
  grid-template-columns: clamp(68px, 11vw, 88px) minmax(0, 1fr);
  padding: 13px;
  border-radius: 14px;
}

.transaction-skeleton span {
  display: block;
  border-radius: 7px;
  background: #e8efe7;
}

.transaction-skeleton > span {
  aspect-ratio: 4 / 3;
}

.transaction-skeleton div span {
  width: 48%;
  height: 13px;
  margin-block: 8px;
}

.transaction-skeleton div span:first-child {
  width: 32%;
}

.transaction-pagination {
  gap: 14px;
  margin-top: 18px;
}

.empty-transactions {
  padding-block: 40px;
  border-radius: 14px;
  color: var(--reloop-muted);
}
</style>
