<script setup>
/**
 * 会員ページのナビゲーション
 */
import { computed } from "vue";
import { useStore } from "vuex";

import MemberAvatar from "../features/user/components/MemberAvatar.vue";

const store = useStore();
const profile = computed(() => store.state.user.profile);
const notificationCount = computed(
  () => store.getters["notifications/unreadCount"],
);

defineProps({
  activeMenu: { type: String, required: true },
});
defineEmits(["select"]);

const navigation = [
  {
    label: "アイテム",
    entries: [
      {
        id: "home",
        label: "ホーム",
        icon: "M3 11l9-8 9 8M5 10v10h14V10",
        available: true,
      },
      {
        id: "search",
        label: "アイテムを探す",
        icon: "M15 15l5 5M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
        available: true,
      },
      {
        id: "favorites",
        label: "お気に入り",
        icon: "M12 20S4 15 4 9a4.5 4.5 0 0 1 8-2 4.5 4.5 0 0 1 8 2c0 6-8 11-8 11Z",
        available: true,
      },
      {
        id: "publish",
        label: "アイテムを出品",
        icon: "M12 5v14M5 12h14",
        available: true,
      },
      {
        id: "listings",
        label: "出品したアイテム",
        icon: "M4 6h16v14H4zM8 6V3h8v3M9 11h6",
        available: true,
      },
    ],
  },
  {
    label: "取引・連絡",
    entries: [
      {
        id: "transactions",
        label: "取引管理",
        icon: "M3 8h17l-4-4M21 16H4l4 4",
        available: true,
      },
      {
        id: "messages",
        label: "メッセージ",
        icon: "M4 5h16v11H9l-5 4V5ZM8 9h8M8 12h5",
        available: true,
      },
      {
        id: "notifications",
        label: "お知らせ",
        icon: "M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Zm5 3h4",
        available: true,
      },
    ],
  },
  {
    label: "アカウント",
    entries: [
      {
        id: "settings",
        label: "設定",
        icon: "M10 3h4l.6 2.2 1.5.9 2.2-.6 2 3.5-1.6 1.6v1.8l1.6 1.6-2 3.5-2.2-.6-1.5.9L14 20h-4l-.6-2.2-1.5-.9-2.2.6-2-3.5 1.6-1.6v-1.8L3.7 9l2-3.5 2.2.6 1.5-.9L10 3Z M15 11.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
        available: true,
      },
    ],
  },
  {
    label: "ヘルプ",
    entries: [
      {
        id: "help",
        label: "ヘルプセンター",
        icon: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.1-1.5 2.5m0 2.7h.01",
        available: true,
      },
    ],
  },
];
</script>

<template>
  <aside class="member-sidebar d-flex flex-column bg-white">
    <RouterLink
      class="member-brand d-block mw-100"
      :to="{ name: 'member-home' }"
      aria-label="ReLoop ホーム"
    >
      <img
        class="d-block w-100 h-auto"
        src="../assets/images/reloop-logo.webp"
        alt="ReLoop"
        width="720"
        height="240"
      />
    </RouterLink>
    <nav class="member-nav" aria-label="メインナビゲーション">
      <div
        v-for="group in navigation"
        :key="group.label"
        class="nav-group"
        role="group"
        :aria-label="group.label"
      >
        <p class="nav-heading m-0">{{ group.label }}</p>
        <button
          v-for="entry in group.entries"
          :key="entry.id"
          type="button"
          class="btn nav-button align-items-center text-start border-0"
          :class="{ active: activeMenu === entry.id }"
          :disabled="!entry.available"
          :aria-current="activeMenu === entry.id ? 'page' : undefined"
          @click="$emit('select', entry.id)"
        >
          <svg
            class="flex-shrink-0"
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.65"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path :d="entry.icon" />
          </svg>
          {{ entry.label }}
          <span
            v-if="entry.id === 'notifications' && notificationCount"
            class="notification-count flex-shrink-0 ms-auto rounded-pill fw-bold"
          >
            <span class="visually-hidden">未読</span>{{ notificationCount }}
          </span>
        </button>
      </div>
    </nav>
    <div class="sidebar-footer d-grid">
      <button
        class="btn publish-button text-nowrap border-0"
        type="button"
        @click="$emit('select', 'publish')"
      >
        <span aria-hidden="true">＋</span> アイテムを出品
      </button>
      <RouterLink
        class="member-profile d-flex align-items-center text-decoration-none"
        :to="{ name: 'member-profile' }"
        :aria-label="`${profile.name}のプロフィール`"
      >
        <MemberAvatar :name="profile.name" :src="profile.avatar" />
        <span class="profile-label text-truncate" :title="profile.name">{{
          profile.name
        }}</span>
      </RouterLink>
    </div>
  </aside>
</template>

<style scoped>
.member-sidebar {
  gap: 24px;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 16px;
  border-right: 1px solid #ebefe8;
}

.member-brand {
  width: 168px;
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
  padding: 0 12px 3px;
  color: var(--reloop-muted);
  font-size: 0.74rem;
  font-weight: 650;
}

.nav-button,
.publish-button {
  --bs-btn-padding-y: 9px;
  --bs-btn-padding-x: 12px;
  --bs-btn-border-radius: 10px;
  --bs-btn-hover-border-color: transparent;
  --bs-btn-active-color: var(--bs-btn-hover-color);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: transparent;
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 46px;
  font-size: inherit;
  line-height: inherit;
}

.nav-button {
  --bs-btn-color: var(--reloop-muted);
  --bs-btn-hover-bg: #e8f0e3;
  --bs-btn-hover-color: var(--reloop-green);
  --bs-btn-disabled-opacity: 0.66;
  display: flex;
  gap: 10px;
}

.nav-button.active {
  font-weight: 700;
}

.publish-button {
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-hover-bg: var(--bs-btn-bg);
  --bs-btn-hover-color: var(--bs-btn-color);
  width: 100%;
}

.notification-count {
  display: inline-grid;
  min-width: 19px;
  min-height: 19px;
  place-items: center;
  padding: 0 5px;
  background: var(--reloop-green);
  color: #fff;
  font-size: 0.72rem;
  line-height: 1;
}

.sidebar-footer {
  gap: 12px;
  margin-top: auto;
}

.member-profile {
  padding-top: 12px;
  border-top: 1px solid #e7ede6;
  gap: 9px;
  color: var(--reloop-muted);
  font-size: 0.87rem;
}

.profile-label {
  min-width: 0;
}

.member-profile:hover,
.member-profile[aria-current="page"] {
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
    font-size: 0.78rem;
  }

  .publish-button {
    justify-self: start;
    width: auto;
    min-height: 36px;
    font-size: 0.78rem;
  }
}
</style>
