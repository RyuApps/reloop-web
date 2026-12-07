/**
 * フォームの入力エラー管理
 */
import { nextTick, ref } from 'vue';

export function useFieldErrors() {
  const fieldErrors = ref({});

  function showFieldErrors(errors, container) {
    fieldErrors.value = errors;
    if (!Object.keys(errors).length) return false;

    nextTick(() => {
      const firstInvalid = container.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
    });
    return true;
  }

  function clearFieldError(field) {
    delete fieldErrors.value[field];
  }

  function resetFieldErrors() {
    fieldErrors.value = {};
  }

  return { fieldErrors, showFieldErrors, clearFieldError, resetFieldErrors };
}
