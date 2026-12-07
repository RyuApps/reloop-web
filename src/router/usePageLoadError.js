/**
 * 読み込みエラー画面への遷移
 */
import { onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export function usePageLoadError() {
  const route = useRoute();
  const router = useRouter();
  const retry = router.options.history.state.pageLoadRetry;
  const retryFilters = retry && retry.path === route.fullPath ? retry.filters : null;
  let active = true;
  onBeforeUnmount(() => { active = false; });

  function showPageLoadError(message, filters = retryFilters) {
    if (!active || router.currentRoute.value.fullPath !== route.fullPath || route.name === 'page-load-error') return;

    router.replace({
      name: 'page-load-error',
      state: { pageLoadRetry: { path: route.fullPath, filters, message } },
    });
  }

  return { showPageLoadError, retryFilters };
}
