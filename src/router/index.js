import { createRouter, createWebHistory } from 'vue-router';

import store from '../stores';
import DefaultLayout from '../layouts/DefaultLayout.vue';
import MemberLayout from '../layouts/MemberLayout.vue';
import HelpCenterView from '../views/HelpCenterView.vue';
import HomeView from '../views/HomeView.vue';
import ItemDetailView from '../views/ItemDetailView.vue';
import ItemSearchView from '../views/ItemSearchView.vue';
import ListingEditorView from '../views/ListingEditorView.vue';
import MyListingsView from '../views/MyListingsView.vue';
import MemberHomeView from '../views/MemberHomeView.vue';
import MemberProfileView from '../views/MemberProfileView.vue';
import SellerProfileView from '../views/SellerProfileView.vue';
import MessageView from '../views/MessageView.vue';
import NotificationView from '../views/NotificationView.vue';
import PageLoadErrorView from '../views/PageLoadErrorView.vue';
import SettingsView from '../views/SettingsView.vue';
import TransactionDetailView from '../views/TransactionDetailView.vue';
import TransactionListView from '../views/TransactionListView.vue';

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      children: [
        { path: '', name: 'home', component: HomeView },
        {
          path: '',
          component: MemberLayout,
          meta: { requiresAuth: true },
          children: [
            { path: 'error', name: 'page-load-error', component: PageLoadErrorView },
            { path: 'help', name: 'help-center', component: HelpCenterView },
            { path: 'settings', name: 'settings', component: SettingsView },
            { path: 'profile', name: 'member-profile', component: MemberProfileView },
            { path: 'sellers/:id', name: 'seller-profile', component: SellerProfileView },
            { path: 'notifications', name: 'notifications', component: NotificationView },
            { path: 'messages', name: 'messages', component: MessageView },
            { path: 'transactions', name: 'transaction-list', component: TransactionListView },
            { path: 'transactions/:id', name: 'transaction-detail', component: TransactionDetailView },
            { path: 'home', name: 'member-home', component: MemberHomeView },
            { path: 'items', name: 'item-search', component: ItemSearchView },
            { path: 'items/mine', name: 'my-listings', component: MyListingsView },
            { path: 'items/new', name: 'item-publish', component: ListingEditorView },
            { path: 'items/:id/edit', name: 'item-edit', component: ListingEditorView },
            { path: 'items/:id', name: 'item-detail', component: ItemDetailView },
          ],
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true;
  try {
    if (await store.dispatch('auth/restoreSession')) return true;
  } catch (error) {
    if (error.status !== 401 && error.status !== 404) {
      return { name: 'home', query: { session: 'unavailable' } };
    }
  }
  return { name: 'home' };
});

export default router;
