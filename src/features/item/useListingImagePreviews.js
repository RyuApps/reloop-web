/**
 * 出品画像のプレビュー管理
 */
import { onBeforeUnmount, ref, watch } from 'vue';

export function useListingImagePreviews(getFiles) {
  const urls = new Map();
  const previews = ref([]);

  watch(getFiles, (files) => {
    for (const [file, url] of urls) {
      if (!files.includes(file)) {
        URL.revokeObjectURL(url);
        urls.delete(file);
      }
    }

    previews.value = files.map((file) => {
      if (!(file instanceof Blob)) return { url: file.url };
      if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
      return { url: urls.get(file) };
    });
  }, { immediate: true });

  onBeforeUnmount(() => {
    urls.forEach((url) => URL.revokeObjectURL(url));
  });

  return previews;
}
