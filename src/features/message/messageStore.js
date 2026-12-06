const sampleConversations = [
  {
    id: 'bookshelf',
    person: '中村',
    itemId: 'bookshelf',
    unread: true,
    messages: [
      { id: '1', sender: 'other', text: 'はじめまして。本棚の譲渡を希望しています。まだ受付中でしょうか？', sentAt: '2026-12-05T10:15:00+09:00' },
      { id: '2', sender: 'self', text: 'はじめまして。はい、まだお譲りできます。', sentAt: '2026-12-05T10:32:00+09:00' },
      { id: '3', sender: 'other', text: 'ありがとうございます。土曜日の午後に引き取りに伺えます。', sentAt: '2026-12-05T10:38:00+09:00' },
    ],
  },
  {
    id: 'desk-chair',
    person: '田中',
    itemId: 'desk-chair',
    unread: true,
    messages: [
      { id: '1', sender: 'self', text: 'デスクチェアを拝見しました。ペンスタンドとの交換は可能でしょうか？', sentAt: '2026-12-05T09:20:00+09:00' },
      { id: '2', sender: 'other', text: 'ご連絡ありがとうございます。ペンスタンドの写真を確認してからお返事しますね。', sentAt: '2026-12-05T09:45:00+09:00' },
    ],
  },
  {
    id: 'houseplant',
    person: '小林',
    itemId: 'houseplant',
    unread: false,
    messages: [
      { id: '1', sender: 'other', text: '観葉植物は鉢に入れたままお渡しできます。', sentAt: '2026-12-02T15:00:00+09:00' },
      { id: '2', sender: 'self', text: '助かります。受け渡しの場所は駅前でいかがでしょうか？', sentAt: '2026-12-02T15:25:00+09:00' },
    ],
  },
];

export default {
  namespaced: true,
  state: () => ({
    conversations: sampleConversations.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map((message) => ({ ...message })),
    })),
  }),
  mutations: {
    markRead(state, id) {
      const conversation = state.conversations.find((entry) => entry.id === id);
      if (conversation) conversation.unread = false;
    },
    sendMessage(state, { id, text }) {
      const conversation = state.conversations.find((entry) => entry.id === id);
      const content = text.trim();
      if (!conversation || !content || content.length > 1000) return;
      conversation.messages.push({
        id: String(conversation.messages.length + 1),
        sender: 'self',
        text: content,
        sentAt: new Date().toISOString(),
      });
    },
  },
};
