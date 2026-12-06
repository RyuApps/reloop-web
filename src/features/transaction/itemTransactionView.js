import { shippingFeeOptions } from '../item/listingHandover';

const dateTimeFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function itemTransactionView(entry) {
  const fee = shippingFeeOptions(entry.tradeType).find(({ id }) => id === entry.shippingFee);

  return {
    id: entry.uid,
    status: entry.status,
    direction: entry.direction,
    date: entry.createdAt,
    dateLabel: dateTimeFormat.format(new Date(entry.createdAt)),
    person: entry.partnerName,
    avatarUrl: entry.partnerAvatarUrl || '',
    exchangeItem: entry.offeredItemTitle,
    applicationMessage: entry.applicationMessage,
    handoverMethod: entry.handoverMethod,
    shippingFeeLabel: fee ? fee.label : '',
    item: {
      id: entry.itemUid,
      name: entry.itemTitle,
      category: entry.itemCategory,
      area: entry.itemArea,
      type: entry.tradeType,
      imageUrl: entry.coverUrl,
      published: entry.itemStatus === 'published',
    },
  };
}
