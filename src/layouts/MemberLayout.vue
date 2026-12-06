<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import MemberSidebar from './MemberSidebar.vue';

const route = useRoute();
const router = useRouter();
const activeMenu = computed(() => {
  if (route.name === 'help-center') return 'help';
  if (route.name === 'settings') return 'settings';
  if (route.name === 'member-profile') return 'profile';
  if (route.name === 'notifications') return 'notifications';
  if (route.name === 'messages') return 'messages';
  if (route.name === 'transaction-list' || route.name === 'transaction-detail') return 'transactions';
  if (route.name === 'my-listings' || route.name === 'item-edit') return 'listings';
  if (route.name === 'item-publish') return 'publish';
  if (route.name === 'item-search' || route.name === 'item-detail') return 'search';
  return route.query.view === 'favorites' ? 'favorites' : 'home';
});

function selectNavigation(id) {
  if (id === 'help') return router.push({ name: 'help-center' });
  if (id === 'settings') return router.push({ name: 'settings' });
  if (id === 'notifications') return router.push({ name: 'notifications' });
  if (id === 'messages') return router.push({ name: 'messages' });
  if (id === 'transactions') return router.push({ name: 'transaction-list' });
  if (id === 'listings') return router.push({ name: 'my-listings' });
  if (id === 'publish') return router.push({ name: 'item-publish' });
  if (id === 'search') return router.push({ name: 'item-search' });

  const query = id === 'favorites' && activeMenu.value !== 'favorites' ? { view: 'favorites' } : {};
  return router.push({ name: 'member-home', query });
}
</script>

<template>
  <div class="member-layout">
    <MemberSidebar :active-menu="activeMenu" @select="selectNavigation"/>
    <div :key="$route.fullPath" class="member-panel">
      <RouterView/>
    </div>
  </div>
</template>

<style scoped>
.member-layout {
  display: grid;
  grid-template-columns: clamp(200px, 18vw, 254px) minmax(0, 1fr);
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #f5f7f3;
}

.member-panel {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  padding: clamp(16px, 3vw, 36px);
}

@media (max-width: 760px) {
  .member-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }
}
</style>
