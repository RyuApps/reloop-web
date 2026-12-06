<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';

import MemberAvatar from '../features/user/components/MemberAvatar.vue';

const store = useStore();
const profile = computed(() => store.state.user.profile);
const notificationCount = computed(() => store.getters['notifications/unreadCount']);

defineProps({
  activeMenu: { type: String, required: true },
});
defineEmits(['select']);

const navigation = [
  {
    label: 'アイテム',
    entries: [
      { id: 'home', label: 'ホーム', icon: 'M3 11l9-8 9 8M5 10v10h14V10', available: true },
      { id: 'search', label: 'アイテムを探す', icon: 'M15 15l5 5M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z', available: true },
      { id: 'favorites', label: 'お気に入り', icon: 'M12 20S4 15 4 9a4.5 4.5 0 0 1 8-2 4.5 4.5 0 0 1 8 2c0 6-8 11-8 11Z', available: true },
      { id: 'publish', label: 'アイテムを出品', icon: 'M12 5v14M5 12h14', available: true },
      { id: 'listings', label: '出品したアイテム', icon: 'M4 6h16v14H4zM8 6V3h8v3M9 11h6', available: true },
    ],
  },
  {
    label: '取引・連絡',
    entries: [
      { id: 'transactions', label: '取引管理', icon: 'M3 8h17l-4-4M21 16H4l4 4', available: true },
      { id: 'messages', label: 'メッセージ', icon: 'M4 5h16v11H9l-5 4V5ZM8 9h8M8 12h5', available: true },
      { id: 'notifications', label: 'お知らせ', icon: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Zm5 3h4', available: true },
    ],
  },
  {
    label: 'アカウント',
    entries: [
      { id: 'settings', label: '設定', icon: 'M10 3h4l.6 2.2 1.5.9 2.2-.6 2 3.5-1.6 1.6v1.8l1.6 1.6-2 3.5-2.2-.6-1.5.9L14 20h-4l-.6-2.2-1.5-.9-2.2.6-2-3.5 1.6-1.6v-1.8L3.7 9l2-3.5 2.2.6 1.5-.9L10 3Z M15 11.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z', available: true },
    ],
  },
  {
    label: 'ヘルプ',
    entries: [
      { id: 'help', label: 'ヘルプセンター', icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.1-1.5 2.5m0 2.7h.01', available: true },
    ],
  },
];
</script>

<template>
  <aside class="member-sidebar">
    <RouterLink class="member-brand" :to="{ name: 'member-home' }" aria-label="ReLoop ホーム">
      <img src="../assets/images/reloop-logo.webp" alt="ReLoop" width="720" height="240">
    </RouterLink>
    <nav class="member-nav" aria-label="メインナビゲーション">
      <div v-for="group in navigation" :key="group.label" class="nav-group" role="group" :aria-label="group.label">
        <p class="nav-heading">{{ group.label }}</p>
        <button
          v-for="entry in group.entries"
          :key="entry.id"
          type="button"
          :class="{ active: activeMenu === entry.id }"
          :disabled="!entry.available"
          :aria-current="activeMenu === entry.id ? 'page' : undefined"
          @click="$emit('select', entry.id)"
        >
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="entry.icon"/>
          </svg>
          {{ entry.label }}
          <span v-if="entry.id === 'notifications' && notificationCount" class="notification-count">
            <span class="visually-hidden">未読</span>{{ notificationCount }}
          </span>
        </button>
      </div>
    </nav>
    <div class="sidebar-footer">
      <button class="publish-button" type="button" @click="$emit('select', 'publish')">
        <span aria-hidden="true">＋</span> アイテムを出品
      </button>
      <RouterLink class="member-profile" :to="{ name: 'member-profile' }" :aria-label="`${profile.name}のプロフィール`">
        <MemberAvatar :name="profile.name" :src="profile.avatar"/>
        <span class="profile-label" :title="profile.name">{{ profile.name }}</span>
      </RouterLink>
    </div>
  </aside>
</template>

<style scoped>
.member-sidebar {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 16px;
  border-right: 1px solid #ebefe8;
  background: #fff;
}

.member-brand {
  display: block;
  width: 168px;
  max-width: 100%;
}

.member-brand img {
  display: block;
  width: 100%;
  height: auto;
}

.member-nav {
  display: grid;
  gap: 14px;
}

.nav-group {
  display: grid;
  gap: 3px;
}

.nav-heading {
  margin: 0;
  padding: 0 12px 3px;
  color: var(--reloop-muted);
  font-size: .74rem;
  font-weight: 650;
}

.member-nav button,
.publish-button {
  min-height: 46px;
  padding: 9px 12px;
  border: 0;
  border-radius: 10px;
  font: inherit;
}

.member-nav button {
  display: flex;
  align-items: center;
  gap: 10px;
  background: transparent;
  color: var(--reloop-muted);
  text-align: left;
}

.member-nav svg {
  flex-shrink: 0;
}

.member-nav button:disabled {
  opacity: .66;
}

.publish-button {
  width: 100%;
  background: var(--reloop-green);
  color: #fff;
  white-space: nowrap;
}

.member-nav .active,
.member-nav button:enabled:hover {
  background: #e8f0e3;
  color: var(--reloop-green);
}

.member-nav .active {
  font-weight: 700;
}

.notification-count {
  display: inline-grid;
  min-width: 19px;
  min-height: 19px;
  flex: 0 0 auto;
  place-items: center;
  margin-inline-start: auto;
  padding: 0 5px;
  border-radius: 99px;
  background: var(--reloop-green);
  color: #fff;
  font-size: .72rem;
  font-weight: 700;
  line-height: 1;
}

.sidebar-footer {
  display: grid;
  gap: 12px;
  margin-top: auto;
}

.member-profile {
  display: flex;
  padding-top: 12px;
  border-top: 1px solid #e7ede6;
  align-items: center;
  text-decoration: none;
  gap: 9px;
  color: var(--reloop-muted);
  font-size: .87rem;
}

.profile-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-profile:hover,
.member-profile[aria-current='page'] {
  color: var(--reloop-green);
}

@media (max-width: 760px) {
  .member-sidebar {
    position: relative;
    gap: 8px;
    padding: 8px 16px;
    border-right: 0;
  }

  .member-brand {
    width: 124px;
  }

  .member-nav {
    display: flex;
    flex-wrap: wrap;
  }

  .nav-group {
    display: contents;
  }

  .sidebar-footer {
    margin-top: 0;
  }

  .member-profile {
    position: absolute;
    top: 8px;
    right: 16px;
    padding-top: 0;
    border-top: 0;
  }

  .nav-heading,
  .profile-label,
  .member-nav button:disabled {
    display: none;
  }

  .member-nav button {
    gap: 5px;
    min-height: 38px;
    padding: 6px 9px;
    font-size: .78rem;
  }

  .publish-button {
    justify-self: start;
    width: auto;
    min-height: 36px;
    font-size: .78rem;
  }
}
</style>
