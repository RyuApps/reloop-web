<script setup>
/**
 * 受け渡し方法の入力欄
 */
import { computed } from "vue";
import FilterDropdown from "../../../components/FilterDropdown.vue";
import FieldRequirement from "../../../components/FieldRequirement.vue";

import { japanesePrefectureOptions } from "../japanesePrefectures";
import { shippingFeeOptions } from "../listingHandover";

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  tradeType: { type: String, required: true },
});
const emit = defineEmits(["update:modelValue"]);
const fees = computed(() => shippingFeeOptions(props.tradeType));

function update(field, value) {
  emit("update:modelValue", { ...props.modelValue, [field]: value });
}
</script>

<template>
  <section class="handover-field" aria-labelledby="listing-handover">
    <div>
      <h2 id="listing-handover">
        <span class="field-label-with-requirement"
          >受け渡し方法<FieldRequirement />
        </span>
      </h2>
      <p class="help">直接手渡しと配送のどちらかを選択してください。</p>
    </div>

    <fieldset class="method-options d-grid">
      <legend class="visually-hidden">受け渡し方法を選択</legend>
      <label
        class="method-option"
        :class="{ selected: modelValue.method === 'in-person' }"
      >
        <span class="method-heading">
          <input
            id="listing-handover-method"
            type="radio"
            name="listing-handover-method"
            :checked="modelValue.method === 'in-person'"
            @change="update('method', 'in-person')"
          />
          <strong>直接手渡し</strong>
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.4" />
          </svg>
        </span>
        <span class="help">指定の場所で直接受け渡す</span>
      </label>

      <label
        class="method-option"
        :class="{ selected: modelValue.method === 'shipping' }"
      >
        <span class="method-heading">
          <input
            type="radio"
            name="listing-handover-method"
            :checked="modelValue.method === 'shipping'"
            @change="update('method', 'shipping')"
          />
          <strong>配送</strong>
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M2 5h13v12H2zM15 9h4l3 4v4h-7" />
            <circle cx="6" cy="18" r="2" fill="white" />
            <circle cx="18" cy="18" r="2" fill="white" />
          </svg>
        </span>
        <span class="help">配送サービスを利用する</span>
      </label>
    </fieldset>

    <p
      v-if="fieldErrors['listing-handover-method']"
      class="listing-field-error"
      role="alert"
    >
      {{ fieldErrors["listing-handover-method"] }}
    </p>

    <div v-if="modelValue.method === 'in-person'" class="handover-details">
      <fieldset class="area-fields">
        <legend>受け渡しエリア</legend>
        <div class="area-inputs d-grid align-items-start">
          <FilterDropdown
            id="listing-prefecture"
            label="都道府県"
            placeholder="都道府県を選択"
            :model-value="modelValue.prefecture"
            :options="japanesePrefectureOptions"
            searchable
            :validation-error="fieldErrors['listing-prefecture']"
            @update:model-value="update('prefecture', $event)"
          >
            <template #label-suffix>
              <FieldRequirement />
            </template>
          </FilterDropdown>
          <label>
            <span class="field-label-with-requirement"
              >市区町村<FieldRequirement />
            </span>
            <input
              id="listing-municipality"
              :value="modelValue.municipality"
              :aria-invalid="
                fieldErrors['listing-municipality'] ? true : undefined
              "
              :aria-describedby="
                fieldErrors['listing-municipality']
                  ? 'listing-municipality-error'
                  : undefined
              "
              maxlength="48"
              placeholder="例：世田谷区"
              required
              @input="update('municipality', $event.target.value)"
            />
            <span
              v-if="fieldErrors['listing-municipality']"
              id="listing-municipality-error"
              class="listing-field-error"
              role="alert"
              >{{ fieldErrors["listing-municipality"] }}</span
            >
          </label>
        </div>
      </fieldset>
    </div>

    <div v-if="modelValue.method === 'shipping'" class="handover-details">
      <fieldset>
        <legend>
          <span class="field-label-with-requirement"
            >送料の負担<FieldRequirement />
          </span>
        </legend>
        <p class="help fee-description">
          申請者の配送先は、申請が届くと取引詳細に表示されます。
        </p>
        <div class="fee-options d-flex flex-wrap gap-2">
          <label
            v-for="fee in fees"
            :key="fee.id"
            :class="{ selected: modelValue.shippingFee === fee.id }"
          >
            <input
              :id="fee === fees[0] ? 'listing-shipping-fee' : undefined"
              :aria-invalid="
                fieldErrors['listing-shipping-fee'] ? true : undefined
              "
              :aria-describedby="
                fieldErrors['listing-shipping-fee']
                  ? 'listing-shipping-fee-error'
                  : undefined
              "
              type="radio"
              name="listing-shipping-fee"
              :value="fee.id"
              :checked="modelValue.shippingFee === fee.id"
              @change="update('shippingFee', fee.id)"
            />
            {{ fee.label }}
          </label>
        </div>
      </fieldset>
      <p
        v-if="fieldErrors['listing-shipping-fee']"
        id="listing-shipping-fee-error"
        class="listing-field-error"
        role="alert"
      >
        {{ fieldErrors["listing-shipping-fee"] }}
      </p>
      <p
        v-else-if="
          modelValue.shippingFee &&
          !fees.some(({ id }) => id === modelValue.shippingFee)
        "
        class="help"
      >
        送料の負担を選び直してください。
      </p>
      <p v-if="modelValue.shippingFee === 'both-prepaid'" class="help">
        それぞれが自分の発送分の送料を支払います。
      </p>
      <p v-else-if="modelValue.shippingFee === 'both-collect'" class="help">
        それぞれがアイテムを受け取る際に送料を支払います。
      </p>
    </div>
    <label class="note-field">
      <span class="field-label-with-requirement"
        >受け渡しに関する補足<FieldRequirement optional />
      </span>
      <textarea
        :value="modelValue.note"
        rows="2"
        maxlength="300"
        :placeholder="
          modelValue.method === 'shipping'
            ? '発送までの日数や梱包方法など'
            : '最寄り駅や都合のよい時間帯など'
        "
        @input="update('note', $event.target.value)"
      ></textarea>
    </label>
  </section>
</template>

<style scoped>
.handover-field,
.handover-details {
  display: grid;
  gap: 12px;
}

h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

.help {
  margin: 3px 0 0;
  color: var(--reloop-muted);
  font-size: 0.83rem;
  font-weight: 400;
}

.method-options,
.area-inputs {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.method-option {
  display: grid;
  gap: 4px;
  padding: 12px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 11px;
  cursor: pointer;
}

.method-heading,
.fee-options label {
  display: flex;
  align-items: center;
  gap: 7px;
}

.method-heading svg {
  margin-inline-start: auto;
  color: var(--reloop-green);
}

.method-heading input,
.fee-options input {
  accent-color: var(--reloop-green);
}

.handover-field .selected {
  border-color: #a9c5ac;
  background: #edf5eb;
}

.handover-details {
  padding-top: 13px;
  border-top: 1px solid #e7ede6;
}

legend {
  float: none;
  margin-bottom: 7px;
  font-size: 0.9rem;
  font-weight: 650;
}

.fee-description {
  margin: 0 0 8px;
}

.area-fields label,
.note-field {
  display: grid;
  min-width: 0;
  gap: 5px;
  font-size: 0.84rem;
  font-weight: 650;
}

.area-fields input,
.note-field textarea {
  width: 100%;
  min-height: 42px;
  padding: 8px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 10px;
  background: #fff;
  color: var(--reloop-ink);
  font-weight: 400;
}

.area-fields label {
  gap: 7px;
  color: #435a4a;
  font-size: 0.8rem;
}

.area-fields input {
  min-height: 46px;
  padding: 9px 13px;
  border-radius: 12px;
  font-size: 0.86rem;
}

.note-field {
  padding-top: 13px;
  border-top: 1px solid #e7ede6;
}

.note-field textarea {
  resize: vertical;
}

.fee-options label {
  padding: 7px 10px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 9px;
  font-size: 0.84rem;
  cursor: pointer;
}

@media (max-width: 480px) {
  .method-options,
  .area-inputs {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
