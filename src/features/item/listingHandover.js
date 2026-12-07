/**
 * 受け渡し情報の整形と検証
 */
import { japanesePrefectureOptions } from './japanesePrefectures';

const shippingFees = [
  { id: 'prepaid', label: '元払い' },
  { id: 'collect', label: '着払い' },
];
const exchangeShippingFees = [
  { id: 'both-prepaid', label: '双方元払い' },
  { id: 'both-collect', label: '双方着払い' },
];

export function shippingFeeOptions(type) {
  return type === 'exchange' ? [...shippingFees, ...exchangeShippingFees] : shippingFees;
}

export function shippingFeeLabel(type, code) {
  const option = shippingFeeOptions(type).find(({ id }) => id === code);
  return option ? option.label : '';
}

export function createListingHandover(existing) {
  const legacyArea = existing ? existing.area : '';
  const parts = /^(東京都|北海道|大阪府|京都府|[^\s]+?県)\s*(.*)$/.exec(legacyArea || '');
  const saved = (existing && existing.handover) || {};
  const legacyMethod = saved.shipping && !saved.inPerson ? 'shipping' : 'in-person';
  return {
    method: saved.method || legacyMethod,
    prefecture: saved.prefecture || (parts ? parts[1] : ''),
    municipality: saved.municipality || (parts ? parts[2] : legacyArea || ''),
    note: saved.note || '',
    shippingFee: saved.shippingFee || '',
  };
}

export function validateListingHandover(handover, type) {
  const errors = {};
  if (!['in-person', 'shipping'].includes(handover.method)) {
    errors['listing-handover-method'] = '受け渡し方法を選択してください。';
  }
  if (handover.method === 'in-person' && !japanesePrefectureOptions.some(({ id }) => id === handover.prefecture)) {
    errors['listing-prefecture'] = '都道府県を選択してください。';
  }
  if (handover.method === 'in-person' && !handover.municipality.trim()) {
    errors['listing-municipality'] = '市区町村を入力してください。';
  }
  if (handover.method === 'shipping' && !shippingFeeOptions(type).some(({ id }) => id === handover.shippingFee)) {
    errors['listing-shipping-fee'] = '送料の負担を選択してください。';
  }
  return errors;
}

export function normalizeListingHandover(handover) {
  const inPerson = handover.method === 'in-person';
  return {
    method: handover.method,
    prefecture: inPerson ? handover.prefecture.trim() : '',
    municipality: inPerson ? handover.municipality.trim() : '',
    note: handover.note.trim(),
    shippingFee: inPerson ? '' : handover.shippingFee,
  };
}
