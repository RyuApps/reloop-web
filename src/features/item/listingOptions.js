export const listingCategories = ['家具', '家電', '生活雑貨', 'その他']
  .map((label) => ({ id: label, label }));

export const listingTypes = [
  { id: 'gift', label: '無償譲渡' },
  { id: 'exchange', label: '物々交換' },
];

export const listingFilters = [
  { id: 'all', label: 'すべて' },
  ...listingTypes,
  ...listingCategories,
];

export const listingSortOptions = [
  { id: 'newest', label: '新着順' },
  { id: 'oldest', label: '古い順' },
];
