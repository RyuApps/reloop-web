export const transactionStatuses = {
  pending: { label: '承認待ち', tone: 'pending' },
  approved: { label: '受け渡し調整中', tone: 'active' },
  completed: { label: '取引完了', tone: 'neutral' },
  declined: { label: '不承認', tone: 'neutral' },
  cancelled: { label: 'キャンセル済み', tone: 'neutral' },
};

export const transactionSamples = [
  { id: '1', itemId: 'bookshelf', direction: 'incoming', status: 'pending', person: '中村', date: '2026-12-05' },
  { id: '2', itemId: 'folding-table', direction: 'incoming', status: 'approved', person: '山田', date: '2026-12-03' },
  { id: '3', itemId: 'desk-chair', direction: 'outgoing', status: 'pending', person: '田中', date: '2026-12-05' },
  { id: '4', itemId: 'houseplant', direction: 'outgoing', status: 'approved', person: '小林', date: '2026-12-02' },
  { id: '5', itemId: 'rice-cooker', direction: 'outgoing', status: 'completed', person: '高橋', date: '2026-11-28' },
  { id: '6', itemId: 'bicycle', direction: 'incoming', status: 'cancelled', person: '伊藤', date: '2026-11-24' },
];
