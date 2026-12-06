import { sampleItems } from './sampleItems';

const listingDetails = {
  'desk-chair': { category: '家具', categoryCode: 'furniture', seller: '田中', condition: '目立った傷や汚れなし', description: '在宅勤務で使っていたデスクチェアです。座面の高さを調整できます。', exchangePreference: 'デスク周りで使える小物との交換を希望しています。' },
  bookshelf: { category: '家具', categoryCode: 'furniture', seller: '佐藤', condition: 'やや傷や汚れあり', description: '木製の本棚です。棚板に小さな擦れがありますが、本や小物の収納に使えます。' },
  'folding-table': { category: '家具', categoryCode: 'furniture', seller: '鈴木', condition: '目立った傷や汚れなし', description: '脚を折りたたんで収納できる木製の机です。', exchangePreference: '小さめの収納用品との交換を希望しています。' },
  'rice-cooker': { category: '家電', categoryCode: 'appliances', seller: '高橋', condition: '目立った傷や汚れなし', description: '買い替えのため出品します。内釜と電源コードが付いています。' },
  'desk-lamp': { category: '家電', categoryCode: 'appliances', seller: '山本', condition: '目立った傷や汚れなし', description: '角度を調整できるデスクライトです。読書や作業用にお使いいただけます。' },
  'electric-kettle': { category: '家電', categoryCode: 'appliances', seller: '伊藤', condition: 'やや傷や汚れあり', description: '少量のお湯を沸かすのに便利な電気ケトルです。外側に小さな擦れがあります。' },
  houseplant: { category: '生活雑貨', categoryCode: 'household', seller: '小林', condition: '良好', description: '室内で育てている観葉植物です。写真の鉢に入れたままお渡しします。' },
  bicycle: { category: 'その他', categoryCode: 'other', seller: '渡辺', condition: 'やや傷や汚れあり', description: '前かご付きの自転車です。車体に使用に伴う擦れがあります。', exchangePreference: '日用品や工具との交換を希望しています。' },
};
export const listingSamples = Object.entries(listingDetails).map(([id, details]) => ({
  ...sampleItems.find((item) => item.id === id),
  ...details,
}));
