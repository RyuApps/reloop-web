const samples = [
  {
    id: 'listing-request',
    kind: 'transaction',
    title: '本棚に譲渡の申請が届きました',
    description: '中村さんから申請がありました。',
    sentAt: '2026-12-05T10:15:00+09:00',
    unread: true,
    target: { name: 'transaction-detail', params: { id: '1' } },
  },
  {
    id: 'desk-chair-message',
    kind: 'message',
    title: '田中さんからメッセージが届きました',
    description: 'デスクチェアの交換について返信がありました。',
    sentAt: '2026-12-05T09:45:00+09:00',
    unread: true,
    target: { name: 'messages', query: { conversation: 'desk-chair' } },
  },
  {
    id: 'houseplant-approved',
    kind: 'transaction',
    title: '観葉植物の譲渡申請が承認されました',
    description: '取引詳細から受け渡しの日時と場所を調整できます。',
    sentAt: '2026-12-02T16:00:00+09:00',
    unread: false,
    target: { name: 'transaction-detail', params: { id: '4' } },
  },
  {
    id: 'rice-cooker-completed',
    kind: 'transaction',
    title: '炊飯器の取引が完了しました',
    description: '取引内容は取引履歴から確認できます。',
    sentAt: '2026-11-28T17:30:00+09:00',
    unread: false,
    target: { name: 'transaction-detail', params: { id: '5' } },
  },
];

export default {
  namespaced: true,
  state: () => ({ entries: samples.map((entry) => ({ ...entry })) }),
  getters: {
    unreadCount: (state) => state.entries.filter(({ unread }) => unread).length,
  },
  mutations: {
    markRead(state, id) {
      const entry = state.entries.find((notification) => notification.id === id);
      if (entry) entry.unread = false;
    },
    markAllRead(state) {
      for (const entry of state.entries) entry.unread = false;
    },
  },
};
