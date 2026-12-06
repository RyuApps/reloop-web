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

export function handoverView(meetingAt, meetingPlace) {
  if (!meetingAt) return null;
  const date = new Date(meetingAt);
  const parts = Object.fromEntries(dateTimeFormat.formatToParts(date).map(({ type, value }) => [type, value]));
  const month = parts.month.padStart(2, '0');
  const day = parts.day.padStart(2, '0');

  return {
    dateTime: `${parts.year}-${month}-${day}T${parts.hour}:${parts.minute}`,
    dateLabel: dateTimeFormat.format(date),
    timestamp: meetingAt,
    place: meetingPlace,
  };
}

export function itemTransactionView(entry) {
  const fee = shippingFeeOptions(entry.tradeType).find(({ id }) => id === entry.shippingFee);

  return {
    id: entry.uid,
    status: entry.status,
    direction: entry.direction,
    date: entry.createdAt,
    dateLabel: dateTimeFormat.format(new Date(entry.createdAt)),
    partnerUid: entry.partnerUid,
    person: entry.partnerName,
    avatarUrl: entry.partnerAvatarUrl || '',
    exchangeItem: entry.offeredItemTitle,
    applicationMessage: entry.applicationMessage,
    handoverMethod: entry.handoverMethod,
    applicantShippingAddress: entry.applicantShippingAddress,
    handover: handoverView(entry.meetingAt, entry.meetingPlace),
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
