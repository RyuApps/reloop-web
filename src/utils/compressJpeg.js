/**
 * JPEG 画像の圧縮
 */
const maxImageBytes = 1024 * 1024;
const jpegQualities = [0.9, 0.75, 0.6, 0.45, 0.3];
const minImageEdge = 64;

function encodeJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob && blob.size > 0 && blob.type === 'image/jpeg') {
        resolve(blob);
      } else {
        reject(new Error('JPEG 画像を生成できませんでした。'));
      }
    }, 'image/jpeg', quality);
  });
}

export async function compressJpeg(canvas) {
  const resized = document.createElement('canvas');
  let current = canvas;

  while (true) {
    for (const quality of jpegQualities) {
      const blob = await encodeJpeg(current, quality);
      if (blob.size < maxImageBytes) return blob;
    }

    if (Math.max(current.width, current.height) <= minImageEdge) {
      throw new Error('画像を1MB未満に圧縮できませんでした。');
    }

    const currentEdge = Math.max(current.width, current.height);
    const scale = Math.max(minImageEdge / currentEdge, 0.75);
    resized.width = Math.max(1, Math.floor(current.width * scale));
    resized.height = Math.max(1, Math.floor(current.height * scale));
    const context = resized.getContext('2d');
    if (!context) throw new Error('画像のサイズを変更できませんでした。');
    context.imageSmoothingQuality = 'high';
    context.drawImage(canvas, 0, 0, resized.width, resized.height);
    current = resized;
  }
}
