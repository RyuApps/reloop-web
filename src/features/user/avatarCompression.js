const maxAvatarBytes = 1024 * 1024;
const jpegQualities = [0.9, 0.75, 0.6, 0.45, 0.3];
const minAvatarEdge = 64;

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

export async function compressAvatar(canvas) {
  const resized = document.createElement('canvas');
  let current = canvas;

  while (true) {
    for (const quality of jpegQualities) {
      const blob = await encodeJpeg(current, quality);
      if (blob.size < maxAvatarBytes) return blob;
    }

    if (current.width <= minAvatarEdge) {
      throw new Error('画像を1MB未満に圧縮できませんでした。');
    }

    const edge = Math.max(minAvatarEdge, Math.floor(current.width * 0.75));
    resized.width = edge;
    resized.height = edge;
    const context = resized.getContext('2d');
    if (!context) throw new Error('画像のサイズを変更できませんでした。');
    context.imageSmoothingQuality = 'high';
    context.drawImage(canvas, 0, 0, edge, edge);
    current = resized;
  }
}
