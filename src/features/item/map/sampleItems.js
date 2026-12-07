/**
 * 地図表示用のサンプルアイテム
 */
export const sampleItems = [
  { id: 'rice-cooker', name: '炊飯器', area: '中野区', type: 'gift', position: '0% 0%', coordinates: [35.707, 139.664] },
  { id: 'desk-chair', name: 'デスクチェア', area: '杉並区', type: 'exchange', position: '50% 0%', coordinates: [35.700, 139.625] },
  { id: 'bookshelf', name: '本棚', area: '新宿区', type: 'gift', position: '100% 0%', coordinates: [35.694, 139.705] },
  { id: 'kids-clothes', name: '子ども服', area: '練馬区', type: 'gift', position: '0% 100%', coordinates: [35.736, 139.653] },
  { id: 'microwave', name: '電子レンジ', area: '目黒区', type: 'exchange', position: '50% 100%', coordinates: [35.641, 139.698] },
  { id: 'humidifier', name: '加湿器', area: '品川区', type: 'gift', position: '100% 100%', coordinates: [35.610, 139.730] },
  { id: 'electric-kettle', name: '電気ケトル', area: '狛江市', type: 'gift', position: '0% 0%', coordinates: [35.632, 139.579], photoSet: 'additional' },
  { id: 'bicycle', name: '自転車', area: '豊島区', type: 'exchange', position: '50% 0%', coordinates: [35.727, 139.716], photoSet: 'additional' },
  { id: 'desk-lamp', name: 'デスクライト', area: '文京区', type: 'gift', position: '100% 0%', coordinates: [35.714, 139.758], photoSet: 'additional' },
  { id: 'houseplant', name: '観葉植物', area: '渋谷区', type: 'gift', position: '0% 100%', coordinates: [35.669, 139.682], photoSet: 'additional' },
  { id: 'folding-table', name: '折りたたみ机', area: '世田谷区', type: 'exchange', position: '50% 100%', coordinates: [35.645, 139.630], photoSet: 'additional' },
  { id: 'toaster', name: 'トースター', area: '港区', type: 'gift', position: '100% 100%', coordinates: [35.646, 139.746], photoSet: 'additional' },
  { id: 'film-camera', name: 'フィルムカメラ', area: '川崎市麻生区', type: 'exchange', position: '0% 0%', coordinates: [35.596, 139.498], photoSet: 'third', outsideOverview: true },
  { id: 'backpack', name: 'リュックサック', area: '町田市', type: 'exchange', position: 'center', coordinates: [35.582, 139.447], photoSet: 'backpack', outsideOverview: true },
  { id: 'fan', name: '扇風機', area: '川崎市宮前区', type: 'gift', position: '50% 0%', coordinates: [35.599, 139.611], photoSet: 'third', outsideOverview: true },
  { id: 'mug', name: 'マグカップ', area: '川崎市中原区', type: 'gift', position: 'center', coordinates: [35.607, 139.663], photoSet: 'mug', outsideOverview: true },
  { id: 'storage-basket', name: '収納かご', area: '川崎市多摩区', type: 'gift', position: '100% 0%', coordinates: [35.605, 139.549], photoSet: 'third', outsideOverview: true },
];

export function itemsForOverview(items, mapWidth) {
  return mapWidth > 1050 ? items.filter((item) => !item.outsideOverview) : items;
}
