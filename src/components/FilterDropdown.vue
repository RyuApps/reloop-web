<script setup>
/**
 * 絞り込み条件の選択メニュー
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import Dropdown from "bootstrap/js/dist/dropdown";

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  modelValue: { type: String, required: true },
  options: { type: Array, required: true },
  placeholder: { type: String, default: "" },
  validationError: { type: String, default: "" },
  showLabel: { type: Boolean, default: true },
  searchable: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue"]);
const trigger = ref(null);
const menu = ref(null);
const searchField = ref(null);
const query = ref("");
const selected = computed(() =>
  props.options.find((option) => option.id === props.modelValue),
);
const visibleOptions = computed(() => {
  const term = query.value.trim().normalize("NFKC").toLocaleLowerCase("ja");
  return props.options.filter(({ label }) =>
    label.normalize("NFKC").toLocaleLowerCase("ja").includes(term),
  );
});
let dropdown;

function focusSearch() {
  if (searchField.value) searchField.value.focus();
}

function resetSearch() {
  query.value = "";
}

function focusFirstOption() {
  const firstOption = menu.value.querySelector(".dropdown-item");
  if (firstOption) firstOption.focus();
}

onMounted(() => {
  dropdown = new Dropdown(trigger.value);
  trigger.value.addEventListener("shown.bs.dropdown", focusSearch);
  trigger.value.addEventListener("hidden.bs.dropdown", resetSearch);
});

onBeforeUnmount(() => {
  trigger.value.removeEventListener("shown.bs.dropdown", focusSearch);
  trigger.value.removeEventListener("hidden.bs.dropdown", resetSearch);
  dropdown.hide();
  dropdown.dispose();
});

function select(id) {
  emit("update:modelValue", id);
  dropdown.hide();
  trigger.value.focus();
}
</script>

<template>
  <div class="dropdown filter-dropdown">
    <span v-if="showLabel" class="filter-label">
      <span class="field-label-with-requirement">
        {{ label }}<slot name="label-suffix" />
      </span>
    </span>
    <button
      :id="id"
      ref="trigger"
      class="dropdown-toggle filter-trigger d-flex align-items-center justify-content-between text-start"
      type="button"
      data-bs-toggle="dropdown"
      aria-expanded="false"
      aria-haspopup="menu"
      :aria-invalid="validationError ? true : undefined"
      :aria-describedby="validationError ? id + '-error' : undefined"
      :aria-label="label + '：' + (selected ? selected.label : '')"
    >
      <span :class="{ 'filter-placeholder': !selected && placeholder }">
        {{ selected ? selected.label : placeholder || label }}
      </span>
    </button>
    <p
      v-if="validationError"
      :id="id + '-error'"
      class="listing-field-error"
      role="alert"
    >
      {{ validationError }}
    </p>
    <div ref="menu" class="dropdown-menu filter-menu">
      <input
        v-if="searchable"
        ref="searchField"
        v-model="query"
        class="option-search w-100"
        type="search"
        :aria-label="label + 'の選択肢を検索'"
        placeholder="選択肢を検索"
        @keydown.down.prevent="focusFirstOption"
      />
      <ul
        class="filter-options d-grid m-0 p-0"
        role="menu"
        :aria-labelledby="id"
      >
        <li v-for="option in visibleOptions" :key="option.id" role="none">
          <button
            type="button"
            class="dropdown-item filter-option d-flex align-items-center justify-content-between"
            role="menuitemradio"
            :aria-checked="option.id === modelValue"
            @click="select(option.id)"
          >
            <span>{{ option.label }}</span>
            <svg
              v-if="option.id === modelValue"
              width="15"
              height="15"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m4.5 10 3.5 3.5 7.5-7.5" />
            </svg>
          </button>
        </li>
      </ul>
      <p v-if="!visibleOptions.length" class="filter-empty m-0" role="status">
        一致する選択肢がありません。
      </p>
    </div>
  </div>
</template>

<style scoped>
.filter-dropdown {
  display: grid;
  min-width: 0;
  gap: 7px;
}

.filter-label {
  color: #435a4a;
  font-size: 0.8rem;
  font-weight: 650;
}

.filter-trigger {
  min-width: 0;
  min-height: 46px;
  gap: 12px;
  padding: 9px 13px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 12px;
  background: #fff;
  color: var(--reloop-ink);
  font-size: 0.86rem;
}

.filter-trigger span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filter-placeholder {
  color: var(--reloop-placeholder);
}

.filter-trigger::after {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  margin: 0 3px 3px 0;
  border: solid #55765e;
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg);
}

.filter-trigger:hover {
  border-color: #bfc2c0;
}

.filter-trigger:focus-visible,
.filter-trigger[aria-expanded="true"] {
  border-color: var(--reloop-green);
  outline: 0;
  box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.filter-trigger[aria-expanded="true"]::after {
  margin-bottom: -3px;
  transform: rotate(225deg);
}

.filter-menu {
  min-width: 100%;
  max-height: min(330px, 50vh);
  overflow: auto;
  padding: 8px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 16px;
  background: #fcfdfb;
  box-shadow: 0 12px 28px #284c3226, 0 2px 5px #284c3210;
  --bs-dropdown-spacer: 0.45rem;
}

.option-search {
  min-height: 38px;
  margin-bottom: 7px;
  padding: 6px 10px 6px 32px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 9px;
  background: #fff 10px center / 15px no-repeat
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2355765e' stroke-width='1.8'%3E%3Ccircle cx='10' cy='10' r='6'/%3E%3Cpath d='m15 15 5 5'/%3E%3C/svg%3E");
  color: var(--reloop-ink);
  font-size: 0.82rem;
}

.option-search:focus-visible {
  border-color: var(--reloop-green);
  outline: 0;
  box-shadow: 0 0 0 3px var(--reloop-control-focus);
}

.filter-options {
  gap: 2px;
  list-style: none;
}

.filter-empty {
  padding: 9px 8px;
  color: var(--reloop-muted);
  font-size: 0.8rem;
}

.filter-option {
  gap: 12px;
  min-height: 38px;
  padding: 8px 10px;
  border-radius: 9px;
  color: var(--reloop-ink);
  font-size: 0.85rem;
}

.filter-option:hover,
.filter-option:focus-visible {
  background: #eef4eb;
}

.filter-option[aria-checked="true"] {
  background: #e1efdf;
  color: #225839;
  font-weight: 650;
}

.filter-option:focus-visible {
  outline-offset: -2px;
}
</style>
