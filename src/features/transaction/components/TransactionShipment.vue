<script setup>
/**
 * 配送状況と発送・受取確認
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useStore } from "vuex";
import LoadingButtonContent from "../../../components/LoadingButtonContent.vue";

import { itemTransactionsApi } from "../../../api/itemTransactions";

import { usePageLoadError } from "../../../router/usePageLoadError";

const { showPageLoadError } = usePageLoadError();
const props = defineProps({ transaction: { type: Object, required: true } });
const emit = defineEmits(["updated", "shipments"]);
const store = useStore();
const shipments = ref([]);
const status = ref("loading");
const pending = ref("");
const actionError = ref("");
let version = 0;
let mounted = true;
const isExchange = computed(() => props.transaction.item.type === "exchange");
const directions = computed(() =>
  isExchange.value
    ? [true, false]
    : [props.transaction.direction === "incoming"],
);

function shipmentFor(outgoing) {
  return shipments.value.find((shipment) => shipment.outgoing === outgoing);
}

function shipmentLabel(outgoing) {
  const shipment = shipmentFor(outgoing);
  if (shipment && shipment.receivedAt) return "受取確認済み";
  if (shipment && shipment.shippedAt) return "発送済み";
  return "発送待ち";
}

async function loadShipments() {
  const current = ++version;
  const uid = store.state.auth.firebaseUid;
  status.value = "loading";
  try {
    const result = await itemTransactionsApi.listShipments(
      props.transaction.id,
      uid,
    );
    if (current !== version || uid !== store.state.auth.firebaseUid) return;
    if (!Array.isArray(result))
      throw new Error("配送状況の応答形式が不正です。");
    shipments.value = result;
    status.value = "ready";
    emit("shipments", result);
  } catch {
    if (current === version && uid === store.state.auth.firebaseUid) {
      showPageLoadError("配送状況を読み込めませんでした");
      status.value = "error";
    }
  }
}

async function updateShipment(action) {
  if (
    pending.value ||
    status.value !== "ready" ||
    props.transaction.status !== "approved"
  )
    return;

  const id = props.transaction.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () =>
    mounted &&
    id === props.transaction.id &&
    uid === store.state.auth.firebaseUid;
  pending.value = action;
  actionError.value = "";
  try {
    const update =
      action === "dispatch"
        ? itemTransactionsApi.markShipped
        : itemTransactionsApi.markReceived;
    const result = await update(id, uid);
    if (!isCurrent()) return;
    if (!result || result.uid !== id)
      throw new Error("配送更新の応答形式が不正です。");
    emit("updated", result);
    await loadShipments();
  } catch (error) {
    if (isCurrent()) {
      actionError.value =
        (error.status && error.status < 500 && error.message) ||
        "配送状況を更新できませんでした。";
    }
  } finally {
    pending.value = "";
  }
}

onMounted(loadShipments);
onBeforeUnmount(() => {
  mounted = false;
  version++;
});
</script>

<template>
  <section aria-labelledby="shipment-title">
    <h2 id="shipment-title">配送状況</h2>
    <template v-if="status === 'loading'">
      <span class="visually-hidden" role="status">配送状況を読み込み中…</span>
      <ul aria-hidden="true">
        <li v-for="outgoing in directions" :key="String(outgoing)">
          <div class="shipment-loading-copy d-grid">
            <span class="shipment-placeholder d-block" />
            <span
              class="shipment-placeholder shipment-status-placeholder d-block"
            />
          </div>
          <span
            v-if="transaction.status === 'approved' && outgoing"
            class="shipment-placeholder shipment-action-placeholder d-block"
          />
        </li>
      </ul>
    </template>
    <ul v-else-if="status === 'ready'">
      <li v-for="outgoing in directions" :key="String(outgoing)">
        <div>
          <strong>{{
            outgoing ? "自分が送る荷物" : "相手から届く荷物"
          }}</strong>
          <p role="status">{{ shipmentLabel(outgoing) }}</p>
        </div>
        <template v-if="transaction.status === 'approved'">
          <button
            v-if="
              outgoing && (!shipmentFor(true) || !shipmentFor(true).shippedAt)
            "
            type="button"
            class="btn shipment-action border-0"
            :disabled="Boolean(pending)"
            @click="updateShipment('dispatch')"
            :aria-busy="pending === 'dispatch'"
          >
            <LoadingButtonContent :loading="pending === 'dispatch'"
              >発送しました</LoadingButtonContent
            >
          </button>
          <button
            v-if="
              !outgoing &&
              shipmentFor(false) &&
              shipmentFor(false).shippedAt &&
              !shipmentFor(false).receivedAt
            "
            type="button"
            class="btn shipment-action border-0"
            :disabled="Boolean(pending)"
            @click="updateShipment('receipt')"
            :aria-busy="pending === 'receipt'"
          >
            <LoadingButtonContent :loading="pending === 'receipt'"
              >受け取りました</LoadingButtonContent
            >
          </button>
        </template>
      </li>
    </ul>
    <p v-if="actionError" class="shipment-error" role="alert">
      {{ actionError }}
    </p>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

p {
  margin: 5px 0 0;
  color: var(--reloop-muted);
  font-size: 0.85rem;
}

ul {
  display: grid;
  gap: 9px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  padding: 10px 12px;
  border-radius: 9px;
  background: #f5f8f3;
}

.shipment-loading-copy {
  gap: 7px;
  width: min(140px, 48%);
}

.shipment-placeholder {
  height: 14px;
  border-radius: 6px;
  background: #e4ece3;
}

.shipment-status-placeholder {
  width: 65%;
  height: 12px;
}

.shipment-action-placeholder {
  width: 100px;
  height: 40px;
  border-radius: 8px;
}

.shipment-action {
  --bs-btn-padding-y: 7px;
  --bs-btn-padding-x: 14px;
  --bs-btn-border-radius: 8px;
  --bs-btn-bg: var(--reloop-green);
  --bs-btn-color: #fff;
  --bs-btn-font-weight: 650;
  --bs-btn-hover-color: var(--bs-btn-color);
  --bs-btn-hover-bg: var(--bs-btn-bg);
  --bs-btn-active-color: var(--bs-btn-color);
  --bs-btn-active-bg: var(--bs-btn-bg);
  --bs-btn-disabled-color: var(--bs-btn-color);
  --bs-btn-disabled-bg: var(--bs-btn-bg);
  --bs-btn-disabled-opacity: 0.55;
  --bs-btn-focus-box-shadow: 0 0 0 3px var(--reloop-control-focus);
  min-height: 40px;
}

.shipment-error {
  color: #983e39;
}
</style>
