/**
 * 出品画像のアップロード準備
 */
import { compressJpeg } from '../../utils/compressJpeg';

const maxEdge = 1600;

export async function prepareListingImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.floor(image.naturalHeight * scale));

    const context = canvas.getContext('2d');
    if (!context) throw new Error('画像を変換できませんでした。');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await compressJpeg(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}
