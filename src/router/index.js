/**
 * ルート定義とアクセス制御
 */
import { createRouter, createWebHistory } from "vue-router";

import store from "../stores";
import DefaultLayout from "../layouts/DefaultLayout.vue";
import MemberLayout from "../layouts/MemberLayout.vue";
import HelpCenterView from "../views/HelpCenterView.vue";
import HomeView from "../views/HomeView.vue";
import ItemDetailView from "../views/ItemDetailView.vue";
import ItemSearchView from "../views/ItemSearchView.vue";
import LegalDocumentView from "../views/LegalDocumentView.vue";
import ListingEditorView from "../views/ListingEditorView.vue";
import MyListingsView from "../views/MyListingsView.vue";
import MemberHomeView from "../views/MemberHomeView.vue";
import MemberProfileView from "../views/MemberProfileView.vue";
import SellerProfileView from "../views/SellerProfileView.vue";
import MessageView from "../views/MessageView.vue";
import NotificationView from "../views/NotificationView.vue";
import PageLoadErrorView from "../views/PageLoadErrorView.vue";
import SettingsView from "../views/SettingsView.vue";
import TransactionDetailView from "../views/TransactionDetailView.vue";
import TransactionListView from "../views/TransactionListView.vue";

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes: [
    // アプリケーションの共通レイアウト
    {
      path: "/",
      component: DefaultLayout,
      children: [
        // 公開ホーム
        {
          path: "",
          name: "home",
          component: HomeView,
        },
        // プライバシーポリシー
        {
          path: "privacy",
          name: "privacy",
          component: LegalDocumentView,
          props: {
            documentType: "privacy",
          },
        },
        // 利用規約
        {
          path: "terms",
          name: "terms",
          component: LegalDocumentView,
          props: {
            documentType: "terms",
          },
        },
        // ログインが必要な会員ページ
        {
          path: "",
          component: MemberLayout,
          meta: {
            requiresAuth: true,
          },
          children: [
            // 共通の読み込みエラー画面
            {
              path: "error",
              name: "page-load-error",
              component: PageLoadErrorView,
            },
            // ヘルプセンター
            {
              path: "help",
              name: "help-center",
              component: HelpCenterView,
            },
            // アカウント設定
            {
              path: "settings",
              name: "settings",
              component: SettingsView,
            },
            // 本人のプロフィール編集
            {
              path: "profile",
              name: "member-profile",
              component: MemberProfileView,
            },
            // 出品者の公開プロフィール
            {
              path: "sellers/:id",
              name: "seller-profile",
              component: SellerProfileView,
            },
            // お知らせ一覧
            {
              path: "notifications",
              name: "notifications",
              component: NotificationView,
            },
            // メッセージ
            {
              path: "messages",
              name: "messages",
              component: MessageView,
            },
            // 取引管理一覧
            {
              path: "transactions",
              name: "transaction-list",
              component: TransactionListView,
            },
            // 取引詳細
            {
              path: "transactions/:id",
              name: "transaction-detail",
              component: TransactionDetailView,
            },
            // 会員ホームとお気に入り
            {
              path: "home",
              name: "member-home",
              component: MemberHomeView,
            },
            // アイテム検索
            {
              path: "items",
              name: "item-search",
              component: ItemSearchView,
            },
            // 自分の出品一覧
            {
              path: "items/mine",
              name: "my-listings",
              component: MyListingsView,
            },
            // 新規出品
            {
              path: "items/new",
              name: "item-publish",
              component: ListingEditorView,
            },
            // 出品内容の編集
            {
              path: "items/:id/edit",
              name: "item-edit",
              component: ListingEditorView,
            },
            // アイテム詳細
            {
              path: "items/:id",
              name: "item-detail",
              component: ItemDetailView,
            },
          ],
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true;
  try {
    if (await store.dispatch("auth/restoreSession")) return true;
  } catch (error) {
    if (error.status !== 401 && error.status !== 404) {
      return { name: "home", query: { session: "unavailable" } };
    }
  }
  return { name: "home" };
});

export default router;
