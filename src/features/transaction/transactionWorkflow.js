/**
 * 取引状態と操作条件
 */
export const transactionStatuses = {
  pending: { label: '承認待ち', tone: 'pending' },
  approved: { label: '受け渡し調整中', tone: 'active' },
  completed: { label: '取引完了', tone: 'neutral' },
  declined: { label: '不承認', tone: 'neutral' },
  withdrawn: { label: '取り消し済み', tone: 'neutral' },
  cancelled: { label: 'キャンセル済み', tone: 'neutral' },
};

const closedTransactionStatuses = ['completed', 'declined', 'cancelled', 'withdrawn'];

export function transactionSection(transaction) {
  return closedTransactionStatuses.includes(transaction.status) ? 'history' : transaction.direction;
}

export function allowedTransactionStatuses(transaction) {
  if (transaction.status === 'pending') {
    return transaction.direction === 'incoming' ? ['approved', 'declined'] : ['withdrawn'];
  }
  if (transaction.status === 'approved') {
    return transaction.handover ? ['completed', 'cancelled'] : ['cancelled'];
  }
  return [];
}
