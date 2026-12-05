import { sampleItems } from './sampleItems';

const listingDetails = {
  'desk-chair': { category: '家具', seller: '田中' },
  bookshelf: { category: '家具', seller: '佐藤' },
  'folding-table': { category: '家具', seller: '鈴木' },
  'rice-cooker': { category: '家電', seller: '高橋' },
  'desk-lamp': { category: '家電', seller: '山本' },
  'electric-kettle': { category: '家電', seller: '伊藤' },
  houseplant: { category: '生活雑貨', seller: '小林' },
  bicycle: { category: 'その他', seller: '渡辺' },
};
export const listingSamples = Object.entries(listingDetails).map(([id, details]) => ({
  ...sampleItems.find((item) => item.id === id),
  ...details,
}));
export const listingFilters = [
  { id: 'all', label: 'すべて' },
  { id: 'gift', label: '無償譲渡' },
  { id: 'exchange', label: '物々交換' },
  ...['家具', '家電', '生活雑貨', 'その他'].map((label) => ({ id: label, label })),
];
