<script setup>
/**
 * 会員ページの共通レイアウト
 */
import { computed, onBeforeUnmount, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { useStore } from "vuex";

import MemberSidebar from "./MemberSidebar.vue";

const route = useRoute();
const router = useRouter();
const store = useStore();

watch(
  () => store.state.auth.firebaseUid,
  (uid) => {
    if (uid) {
      store.dispatch("user/loadProfile").catch(() => {
        // 取得に失敗した場合は、既存の表示名とアバターを維持する。
      });
    }
  },
  { immediate: true },
);

watch(
  () => store.state.auth.firebaseUid,
  (uid) => {
    store.commit("favorites/update", {
      items: [],
      status: "idle",
      pending: false,
      error: "",
      revision: store.state.favorites.revision + 1,
    });
    if (uid) store.dispatch("favorites/load", uid);
  },
  { immediate: true },
);
let notificationTimer;
function refreshNotifications() {
  if (!document.hidden) store.dispatch("notifications/load");
}

watch(
  () => store.state.auth.firebaseUid,
  (uid) => {
    store.commit("notifications/update", {
      entries: [],
      status: "loading",
      refreshing: false,
      pending: 0,
      error: "",
      revision: store.state.notifications.revision + 1,
    });
    if (uid) refreshNotifications();
  },
  { immediate: true },
);

watch(
  () => route.name,
  (name) => {
    if (name === "notifications") refreshNotifications();
  },
);

onMounted(() => {
  notificationTimer = window.setInterval(refreshNotifications, 15000);
  document.addEventListener("visibilitychange", refreshNotifications);
});
onBeforeUnmount(() => {
  window.clearInterval(notificationTimer);
  document.removeEventListener("visibilitychange", refreshNotifications);
});

const showFavoriteFeedback = computed(
  () =>
    route.query.view === "favorites" ||
    route.name === "item-search" ||
    route.name === "item-detail",
);

const activeMenu = computed(() => {
  if (route.name === "help-center") return "help";
  if (route.name === "settings") return "settings";
  if (route.name === "member-profile") return "profile";
  if (route.name === "notifications") return "notifications";
  if (route.name === "messages") return "messages";
  if (route.name === "transaction-list" || route.name === "transaction-detail")
    return "transactions";
  if (route.name === "my-listings" || route.name === "item-edit")
    return "listings";
  if (route.name === "item-publish") return "publish";
  if (route.name === "item-search" || route.name === "item-detail")
    return "search";
  return route.query.view === "favorites" ? "favorites" : "home";
});

function selectNavigation(id) {
  if (id === "help") return router.push({ name: "help-center" });
  if (id === "settings") return router.push({ name: "settings" });
  if (id === "notifications") return router.push({ name: "notifications" });
  if (id === "messages") return router.push({ name: "messages" });
  if (id === "transactions") return router.push({ name: "transaction-list" });
  if (id === "listings") return router.push({ name: "my-listings" });
  if (id === "publish") return router.push({ name: "item-publish" });
  if (id === "search") return router.push({ name: "item-search" });

  const query = id === "favorites" ? { view: "favorites" } : {};
  return router.push({ name: "member-home", query });
}
</script>

<template>
  <div class="member-layout d-grid w-100 overflow-hidden">
    <MemberSidebar :active-menu="activeMenu" @select="selectNavigation" />
    <div
      :key="$route.name === 'seller-profile' ? $route.path : $route.fullPath"
      class="member-panel overflow-auto"
    >
      <div
        v-if="
          $route.query.view !== 'favorites' &&
          showFavoriteFeedback &&
          store.state.favorites.status === 'error'
        "
        class="favorite-feedback mt-0 mx-0 mb-3"
      >
        <p class="d-inline" role="alert">お気に入りを読み込めませんでした。</p>
      </div>
      <p
        v-else-if="showFavoriteFeedback && store.state.favorites.error"
        class="favorite-feedback mt-0 mx-0 mb-3"
        role="alert"
      >
        {{ store.state.favorites.error }}
      </p>
      <RouterView />
    </div>
  </div>
</template>

<style scoped>
.member-layout {
  grid-template-columns: clamp(200px, 18vw, 254px) minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  background: #f5f7f3;
}

.member-panel {
  min-height: 0;
  overscroll-behavior-y: contain;
  padding: clamp(16px, 3vw, 36px);
}

.favorite-feedback {
  color: var(--reloop-ink);
}

.favorite-feedback p {
  margin-right: 12px;
}

@media (max-width: 760px) {
  .member-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }
}
</style>
