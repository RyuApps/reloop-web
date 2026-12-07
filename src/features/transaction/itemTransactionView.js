/**
 * 取引情報の表示用データ
 */
import { shippingFeeLabel } from '../item/listingHandover';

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

function canViewDetail(uid, permission, listingStatus, transactionStatus) {
  if (!uid) return false;
  if (typeof permission === 'boolean') return permission;

  // Older API responses only provide listing and transaction statuses.
  return listingStatus === 'published'
    || (['approved', 'completed'].includes(transactionStatus) && ['reserved', 'completed'].includes(listingStatus));
}

export function itemTransactionView(entry) {
  return {
    id: entry.uid,
    status: entry.status,
    direction: entry.direction,
    date: entry.createdAt,
    dateLabel: dateTimeFormat.format(new Date(entry.createdAt)),
    partnerUid: entry.partnerUid,
    person: entry.partnerName,
    avatarUrl: entry.partnerAvatarUrl || '',
    exchangeItem: entry.offeredItemTitle ? {
      id: entry.offeredItemUid,
      name: entry.offeredItemTitle,
      category: entry.offeredItemCategory,
      condition: entry.offeredItemCondition,
      imageUrl: entry.offeredItemCoverUrl,
      canViewDetail: canViewDetail(
        entry.offeredItemUid, entry.offeredItemCanViewDetail, entry.offeredItemStatus, entry.status,
      ),
    } : null,
    applicationMessage: entry.applicationMessage,
    handoverMethod: entry.handoverMethod,
    shippingDestination: entry.tradeType === 'exchange' && entry.direction === 'outgoing'
      ? entry.sellerShippingAddress : entry.applicantShippingAddress,
    handover: handoverView(entry.meetingAt, entry.meetingPlace),
    shippingFeeLabel: shippingFeeLabel(entry.tradeType, entry.shippingFee),
    item: {
      id: entry.itemUid,
      name: entry.itemTitle,
      category: entry.itemCategory,
      area: entry.itemArea,
      type: entry.tradeType,
      imageUrl: entry.coverUrl,
      canViewDetail: canViewDetail(entry.itemUid, entry.itemCanViewDetail, entry.itemStatus, entry.status),
    },
  };
}
