/**
 * 公開アイテムのカード用データ
 */
export function publishedListingCard(item, categoryLabels) {
  return {
    id: item.uid,
    publishedItem: item,
    name: item.title,
    category: categoryLabels.get(item.category),
    categoryCode: item.category,
    area: item.area,
    type: item.tradeType,
    imageUrl: item.coverUrl,
    seller: item.sellerName,
    sellerAvatarUrl: item.sellerAvatarUrl,
  };
}
