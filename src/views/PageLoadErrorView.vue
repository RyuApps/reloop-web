<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const heading = ref(null);
const retry = router.options.history.state.pageLoadRetry;
const title = retry && retry.message ? retry.message : 'ページを読み込めませんでした';

function retryPage() {
  if (retry && typeof retry.path === 'string' && retry.path.startsWith('/') && !retry.path.startsWith('//')) {
    const target = router.resolve(retry.path);
    if (target.meta.requiresAuth && target.name !== 'page-load-error') {
      router.replace({ path: target.path, query: target.query, hash: target.hash, state: { pageLoadRetry: retry } });
      return;
    }
  }
  router.replace({ name: 'member-home' });
}

onMounted(() => heading.value.focus());
</script>

<template>
  <div class="error-page">
    <section class="error-card" aria-labelledby="page-load-error-title">
      <div class="error-icon" aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="3"/>
          <path d="M3 9h18M12 12v2.5m0 3h.01"/>
        </svg>
      </div>
      <h1 id="page-load-error-title" ref="heading" tabindex="-1">{{ title }}</h1>
      <p>少し時間をおいて、もう一度お試しください。</p>
      <button type="button" @click="retryPage">再読み込み</button>
    </section>
  </div>
</template>

<style scoped>
.error-page {
  display: grid;
  min-height: 100%;
  place-items: center;
}

.error-card {
  width: min(100%, 540px);
  padding: clamp(32px, 6vw, 55px) clamp(18px, 5vw, 46px);
  border-radius: 22px;
  background: #fff;
  text-align: center;
}

.error-icon {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  margin: 0 auto 21px;
  border-radius: 20px;
  background: #e7f0e5;
  color: var(--reloop-green);
}

h1 {
  margin: 0;
  font-size: clamp(1.25rem, 3vw, 1.65rem);
  font-weight: 700;
}

p {
  margin: 12px 0 24px;
  color: var(--reloop-muted);
  font-size: .9rem;
  line-height: 1.7;
}

button {
  min-height: 44px;
  padding: 8px 22px;
  border: 0;
  border-radius: 10px;
  background: var(--reloop-green);
  color: #fff;
  font-weight: 600;
}

button:hover {
  background: var(--reloop-green-hover);
}
</style>
