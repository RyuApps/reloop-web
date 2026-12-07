/**
 * 問い合わせダイアログの状態管理
 */
import { nextTick, ref } from 'vue';

export function useContactDialog(retryFilters) {
  const contactOpen = ref(Boolean(retryFilters && retryFilters.dialog === 'contact'));
  const contactDraft = ref('');
  const contactButton = ref(null);

  function openContact() {
    contactOpen.value = true;
  }

  async function closeContact() {
    contactOpen.value = false;
    await nextTick();
    if (contactButton.value) contactButton.value.focus();
  }

  return { contactOpen, contactDraft, contactButton, openContact, closeContact };
}
