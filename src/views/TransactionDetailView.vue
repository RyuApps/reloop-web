<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';
import LoadingButtonContent from '../components/ui/LoadingButtonContent.vue';

import FieldRequirement from '../components/ui/FieldRequirement.vue';
import { useFieldErrors } from '../components/ui/useFieldErrors';
import { itemTransactionsApi } from '../api/itemTransactions';
import { listingConditions } from '../features/item/listingOptions';
import { useListingCategories } from '../features/item/useListingCategories';
import { handoverView, itemTransactionView } from '../features/transaction/itemTransactionView';
import ItemFactIcon from '../features/item/components/ItemFactIcon.vue';
import ItemPhoto from '../features/item/components/ItemPhoto.vue';
import SellerAvatar from '../features/item/components/SellerAvatar.vue';
import ContactMemberDialog from '../features/message/components/ContactMemberDialog.vue';
import TransactionHandover from '../features/transaction/components/TransactionHandover.vue';
import TransactionShipment from '../features/transaction/components/TransactionShipment.vue';
import TransactionProgress from '../features/transaction/components/TransactionProgress.vue';
import TransactionStatusBadge from '../features/transaction/components/TransactionStatusBadge.vue';
import { allowedTransactionStatuses, transactionSection } from '../features/transaction/transactionWorkflow';

import { usePageLoadError } from '../router/usePageLoadError';

const { showPageLoadError, retryFilters } = usePageLoadError();
const transactionActions = {
  approved: {
    label: '申請を承認する',
    title: '申請を承認しますか？',
    description: '承認すると取引が成立し、対象のアイテムは取引中になります。',
    confirm: '承認する',
  },
  declined: {
    label: '申請を拒否する',
    title: '申請を拒否しますか？',
    description: 'この申請は不承認となり、終了します。',
    confirm: '拒否する',
  },
  withdrawn: {
    label: '申請を取り消す',
    title: '申し込みを取り消しますか？',
    description: '送信した申し込みを取り消します。',
    confirm: '取り消す',
  },
  completed: {
    label: '受け渡し完了を確認する',
    title: '取引を完了しますか？',
    description: 'アイテムの受け渡しが済んでいることを確認してください。',
    confirm: '取引を完了する',
  },
  cancelled: {
    label: '取引をキャンセルする',
    title: '取引をキャンセルしますか？',
    description: '成立した取引を終了します。',
    confirm: '取引をキャンセルする',
  },
};
const route = useRoute();
const store = useStore();
const { categories } = useListingCategories();
const serverTransaction = ref(null);
const shipments = ref([]);
const status = ref('loading');
let version = 0;
const transaction = serverTransaction;
const item = computed(() => {
  if (!serverTransaction.value) return null;
  const listing = serverTransaction.value.item;
  const category = categories.value.find(({ id }) => id === listing.category);
  return { ...listing, category: category ? category.label : '' };
});
const exchangeItem = computed(() => {
  const listing = transaction.value && transaction.value.exchangeItem;
  if (!listing) return null;
  const category = categories.value.find(({ id }) => id === listing.category);
  const condition = listingConditions.find(({ id }) => id === listing.condition);
  return {
    ...listing,
    facts: [category && category.label, condition && condition.label].filter(Boolean).join(' ・ '),
  };
});
const transactionItems = computed(() => {
  if (!item.value) return [];
  const listing = {
    ...item.value,
    key: 'listing',
    tradeLabel: item.value.type === 'exchange' ? '物々交換' : '無償譲渡',
    facts: [item.value.category, item.value.area].filter(Boolean).join(' ・ '),
  };
  if (!exchangeItem.value) return [{ ...listing, heading: '取引アイテム' }];

  const offered = { ...exchangeItem.value, key: 'offer' };
  const incoming = transaction.value.direction === 'incoming';
  return [
    { ...(incoming ? listing : offered), heading: '自分のアイテム' },
    { ...(incoming ? offered : listing), heading: '相手のアイテム' },
  ];
});
function canViewItem(entry) {
  return Boolean(entry.id) && (entry.status === 'published'
    || (['approved', 'completed'].includes(transaction.value.status) && ['reserved', 'completed'].includes(entry.status)));
}
const actions = computed(() => {
  const entry = serverTransaction.value;
  if (!entry) return [];
  if (entry.status === 'pending') return allowedTransactionStatuses(entry);
  return entry.status === 'approved' && entry.handoverMethod === 'in-person' && entry.handover
    && entry.direction === 'outgoing' ? ['completed'] : [];
});
const backQuery = computed(() => {
  if (route.query.view || route.query.page) return { view: route.query.view, page: route.query.page };
  return transaction.value ? { view: transactionSection(transaction.value) } : {};
});
const dateLabel = computed(() => transaction.value.dateLabel);

async function loadTransaction(allowErrorPage = true) {
  const current = ++version;
  const id = route.params.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => current === version && id === route.params.id && uid === store.state.auth.firebaseUid;
  serverTransaction.value = null;
  shipments.value = [];
  status.value = 'loading';
  if (!uid) return;
  try {
    const result = await itemTransactionsApi.getDetail(id, uid);
    if (!isCurrent()) return;
    if (!result || result.uid !== id) throw new Error('取引詳細の応答形式が不正です。');
    serverTransaction.value = itemTransactionView(result);
    status.value = 'ready';
  } catch (error) {
    if (isCurrent()) {
      if (error.status === 404) status.value = 'missing';
      else if (allowErrorPage) showPageLoadError('取引を読み込めませんでした');
      else status.value = 'refresh-error';
    }
  }
}

watch([() => route.params.id, () => store.state.auth.firebaseUid], () => loadTransaction(), { immediate: true });
onBeforeUnmount(() => { version++; });
const nextStep = computed(() => {
  const entry = transaction.value;
  if (!entry) return '';
  if (entry.status === 'pending') {
    return entry.direction === 'incoming' ? '内容を確認し、申請を承認または拒否してください。' : '出品者の承認をお待ちください。';
  }
  if (entry.status === 'approved' && entry.handoverMethod === 'in-person' && entry.handover
    && entry.direction === 'incoming') {
    return '受け渡し後に、申請者が取引の完了を確認します。';
  }
  return '';
});
const actionError = ref('');
const updating = ref(false);
const savingMeeting = ref(false);
const draftDates = ref(['']);
const draftPlace = ref('');
const draftSellerAddress = ref('');
const meetingCandidates = ref([]);
const candidateStatus = ref('idle');
const proposedCandidate = ref(null);
const meetingConfirmation = ref(null);
const isShippingExchange = computed(() => transaction.value && transaction.value.handoverMethod === 'shipping'
  && transaction.value.item.type === 'exchange');
const requiresSellerAddress = computed(() => pendingStatus.value === 'approved' && isShippingExchange.value);
const requiresCandidates = computed(() => pendingStatus.value === 'approved'
  && transaction.value && transaction.value.handoverMethod === 'in-person');
const { fieldErrors, showFieldErrors, clearFieldError, resetFieldErrors } = useFieldErrors();
const meetingError = ref('');
const pendingStatus = ref('');
const pendingAction = computed(() => transactionActions[pendingStatus.value]);
const confirmation = ref(null);
const actionsHeading = ref(null);
const contactOpen = ref(Boolean(retryFilters && retryFilters.dialog === 'contact'));
const contactDraft = ref('');
const contactButton = ref(null);

async function closeContact() {
  contactOpen.value = false;
  await nextTick();
  if (contactButton.value) contactButton.value.focus();
}

function askToChangeStatus(nextStatus) {
  actionError.value = '';
  resetFieldErrors();
  draftDates.value = [''];
  draftPlace.value = '';
  draftSellerAddress.value = '';
  pendingStatus.value = nextStatus;
  confirmation.value.showModal();
}

function validateCandidates() {
  const errors = {};
  if (!draftPlace.value.trim()) errors.place = '待ち合わせ場所を入力してください。';
  const now = Date.now();
  for (const [index, date] of draftDates.value.entries()) {
    if (!date) {
      errors[index] = '候補日時を入力してください。';
    } else if (!(Date.parse(`${date}+09:00`) > now)) {
      errors[index] = '現在より後の日時を入力してください。';
    } else if (draftDates.value.indexOf(date) !== index) {
      errors[index] = 'ほかの候補と異なる日時を入力してください。';
    }
  }
  return errors;
}

function removeCandidate(index) {
  draftDates.value.splice(index, 1);
  for (let position = index; position <= draftDates.value.length; position++) {
    clearFieldError(position);
  }
}

async function confirmStatus() {
  if (updating.value || !actions.value.includes(pendingStatus.value)) return;
  actionError.value = '';
  const errors = requiresCandidates.value ? validateCandidates() : {};
  if (requiresSellerAddress.value && !draftSellerAddress.value.trim()) {
    errors.sellerAddress = '受け取り先の住所を入力してください。';
  }
  if (showFieldErrors(errors, confirmation.value)) return;

  const nextStatus = pendingStatus.value;
  const id = transaction.value.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => id === route.params.id && uid === store.state.auth.firebaseUid;
  updating.value = true;

  try {
    const data = { status: nextStatus };
    if (requiresCandidates.value) {
      data.meetingCandidates = draftDates.value.map((date) => `${date}+09:00`);
      data.meetingPlace = draftPlace.value.trim();
    }
    if (requiresSellerAddress.value) data.sellerShippingAddress = draftSellerAddress.value.trim();
    const result = nextStatus === 'completed'
      ? await itemTransactionsApi.completeHandover(id, uid)
      : await itemTransactionsApi.updateStatus(id, data, uid);
    if (!isCurrent()) return;
    if (!result || result.uid !== id || result.status !== nextStatus) {
      throw new Error('取引更新の応答形式が不正です。');
    }
    serverTransaction.value = itemTransactionView(result);
    confirmation.value.close();
    await nextTick();
    if (actionsHeading.value) actionsHeading.value.focus();
  } catch (error) {
    if (!isCurrent()) return;
    actionError.value = error.status && error.status < 500
      ? error.message : '取引状況を更新できませんでした。もう一度お試しください。';
    if (error.type === 'ITEM_TRANSACTION_STATUS_CONFLICT') {
      confirmation.value.close();
      await loadTransaction(false);
    }
  } finally {
    updating.value = false;
  }
}

async function saveMeeting({ dateTime, place }) {
  if (savingMeeting.value || updating.value) return;
  const id = transaction.value.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => id === route.params.id && uid === store.state.auth.firebaseUid;
  meetingError.value = '';
  savingMeeting.value = true;

  try {
    const result = await itemTransactionsApi.saveMeeting(id, {
      meetingAt: `${dateTime}+09:00`,
      meetingPlace: place,
    }, uid);
    if (!isCurrent()) return;
    if (!result || result.uid !== id || !result.meetingAt) throw new Error('予定の応答形式が不正です。');
    serverTransaction.value = itemTransactionView(result);
  } catch (error) {
    if (isCurrent()) {
      meetingError.value = error.type === 'VALIDATION_FAILED' ? 'これからの日時と待ち合わせ場所を入力してください。'
        : error.status && error.status < 500 ? error.message : '受け渡しの予定を保存できませんでした。';
    }
  } finally {
    savingMeeting.value = false;
  }
}

async function loadMeetingCandidates() {
  const entry = serverTransaction.value;
  const uid = store.state.auth.firebaseUid;
  meetingCandidates.value = [];
  candidateStatus.value = 'idle';
  if (!entry || entry.status !== 'approved' || entry.handoverMethod !== 'in-person') return;

  candidateStatus.value = 'loading';
  try {
    const result = await itemTransactionsApi.listMeetingCandidates(entry.id, uid);
    if (entry !== serverTransaction.value || uid !== store.state.auth.firebaseUid) return;
    if (!Array.isArray(result)) throw new Error('候補日時の応答形式が不正です。');
    meetingCandidates.value = result.map(({ uid: candidateUid, meetingAt, meetingPlace }) => ({
      ...handoverView(meetingAt, meetingPlace), uid: candidateUid,
    }));
    candidateStatus.value = 'ready';
  } catch {
    if (entry === serverTransaction.value && uid === store.state.auth.firebaseUid) {
      showPageLoadError('候補日時を読み込めませんでした');
      candidateStatus.value = 'error';
    }
  }
}

watch(serverTransaction, loadMeetingCandidates);

function askToSelectMeeting(candidate) {
  proposedCandidate.value = candidate;
  meetingError.value = '';
  meetingConfirmation.value.showModal();
}

async function selectMeeting() {
  const candidate = proposedCandidate.value;
  if (!candidate || savingMeeting.value) return;

  const id = transaction.value.id;
  const uid = store.state.auth.firebaseUid;
  const isCurrent = () => id === route.params.id && uid === store.state.auth.firebaseUid;
  savingMeeting.value = true;
  meetingError.value = '';
  try {
    const result = await itemTransactionsApi.selectMeeting(id, candidate.uid, uid);
    if (!isCurrent()) return;
    if (!result || result.uid !== id || !result.meetingAt) throw new Error('予定の応答形式が不正です。');
    serverTransaction.value = itemTransactionView(result);
    meetingConfirmation.value.close();
  } catch (error) {
    if (!isCurrent()) return;
    if (error.type === 'ITEM_TRANSACTION_MEETING_CONFIRMED') {
      meetingConfirmation.value.close();
      await loadTransaction(false);
    } else {
      meetingError.value = error.status && error.status < 500
        ? error.message : '受け渡しの予定を確定できませんでした。';
    }
  } finally {
    savingMeeting.value = false;
  }
}
</script>

<template>
  <div class="transaction-detail">
    <RouterLink class="back-link" :to="{ name: 'transaction-list', query: backQuery }">
      <span aria-hidden="true">←</span> 取引管理
    </RouterLink>
    <header class="detail-header">
      <div>
        <h1>取引詳細</h1>
        <p v-if="transaction">{{ transaction.direction === 'incoming' ? '届いた申請' : '送った申請' }} ・ <time :datetime="transaction.date">{{ dateLabel }}</time></p>
      </div>
      <TransactionStatusBadge v-if="transaction && item" :status="transaction.status" show-dot/>
    </header>

    <template v-if="transaction && item">
      <div class="detail-panels">
        <div class="detail-column">
          <section class="detail-card" aria-labelledby="transaction-item">
            <div v-for="(entry, index) in transactionItems" :key="entry.key" :class="{ 'exchange-item': index > 0 }">
              <h2 v-if="index === 0" id="transaction-item">{{ entry.heading }}</h2>
              <h3 v-else>{{ entry.heading }}</h3>
              <component
                :is="canViewItem(entry) ? 'RouterLink' : 'div'"
                class="item-link"
                :to="canViewItem(entry) ? { name: 'item-detail', params: { id: entry.id }, query: { transaction: transaction.id } } : undefined"
              >
                <div class="item-cover"><ItemPhoto :item="entry"/></div>
                <div>
                  <span v-if="entry.tradeLabel" class="trade-type">{{ entry.tradeLabel }}</span>
                  <strong>{{ entry.name }}</strong>
                  <p v-if="entry.facts">{{ entry.facts }}</p>
                </div>
                <span v-if="canViewItem(entry)" class="item-arrow" aria-hidden="true">›</span>
              </component>
            </div>
          </section>

          <template v-if="transaction.handoverMethod === 'in-person'">
            <section v-if="transaction.status === 'approved' && !transaction.handover
                && (candidateStatus !== 'ready' || meetingCandidates.length)" class="detail-card" aria-labelledby="meeting-candidates">
              <h2 id="meeting-candidates">受け渡しの候補日時</h2>
              <template v-if="candidateStatus === 'loading' || candidateStatus === 'idle'">
                <span class="visually-hidden" role="status">候補日時を読み込み中…</span>
                <div class="candidate-loading" aria-hidden="true">
                  <span class="candidate-placeholder candidate-place-placeholder"/>
                  <ul class="candidate-times candidate-options">
                    <li v-for="candidate in 2" :key="candidate">
                      <span class="candidate-placeholder candidate-time-placeholder"/>
                      <span v-if="transaction.direction === 'outgoing'" class="candidate-placeholder candidate-action-placeholder"/>
                    </li>
                  </ul>
                </div>
              </template>
              <template v-else-if="candidateStatus === 'ready' && meetingCandidates.length">
                <p class="notice">待ち合わせ場所：{{ meetingCandidates[0].place }}</p>
                <template v-if="transaction.direction === 'outgoing'">
                  <ul class="candidate-times candidate-options">
                    <li v-for="candidate in meetingCandidates" :key="candidate.uid">
                      <time :datetime="candidate.timestamp">{{ candidate.dateLabel }}</time>
                      <button class="primary-button" type="button"
                              :disabled="savingMeeting || Date.parse(candidate.timestamp) <= Date.now()"
                              @click="askToSelectMeeting(candidate)">
                        この日時を選ぶ
                      </button>
                    </li>
                  </ul>
                  <p v-if="meetingError && !proposedCandidate" class="notice action-error" role="alert">{{ meetingError }}</p>
                </template>
                <template v-else>
                  <ul class="candidate-times">
                    <li v-for="candidate in meetingCandidates" :key="candidate.uid">
                      <time :datetime="candidate.timestamp">{{ candidate.dateLabel }}</time>
                    </li>
                  </ul>
                  <p class="notice">申請者が日時を選ぶと、受け渡しの予定が確定します。</p>
                </template>
              </template>
            </section>
            <TransactionHandover
              v-else
              class="detail-card"
              :transaction="transaction"
              :editable="candidateStatus === 'ready' && !meetingCandidates.length"
              :saving="savingMeeting || updating"
              :error="proposedCandidate ? '' : meetingError"
              @save="saveMeeting"
            />
          </template>
          <section v-else class="detail-card" aria-labelledby="transaction-handover">
            <h2 id="transaction-handover">受け渡し方法</h2>
            <dl class="transaction-facts">
              <div><dt>方法</dt><dd>{{ transaction.handoverMethod === 'shipping' ? '配送' : '直接手渡し' }}</dd></div>
              <div v-if="transaction.shippingFeeLabel"><dt>送料の負担</dt><dd>{{ transaction.shippingFeeLabel }}</dd></div>
              <div v-if="transaction.handoverMethod === 'shipping'">
                <dt>{{ isShippingExchange ? '発送先の住所' : '配送先の住所' }}</dt>
                <dd v-if="transaction.shippingDestination" class="shipping-address">
                  {{ transaction.shippingDestination }}
                </dd>
                <dd v-else-if="isShippingExchange && transaction.direction === 'outgoing' && transaction.status === 'pending'">
                  承認後に表示されます
                </dd>
                <dd v-else-if="transaction.direction === 'outgoing' || ['pending', 'approved', 'completed'].includes(transaction.status)">
                  未登録
                </dd>
                <dd v-else>非公開</dd>
              </div>
            </dl>
          </section>
          <section v-if="transaction.applicationMessage" class="detail-card" aria-labelledby="application-message">
            <h2 id="application-message">
              {{ transaction.direction === 'incoming' ? 'メッセージ（申請者より）' : 'メッセージ（自分）' }}
            </h2>
            <p class="application-message">{{ transaction.applicationMessage }}</p>
          </section>
        </div>

        <div class="detail-column">
          <TransactionShipment
            v-if="transaction.handoverMethod === 'shipping' && ['approved', 'completed'].includes(transaction.status)"
            :key="transaction.id"
            class="detail-card"
            :transaction="transaction"
            @shipments="shipments = $event"
            @updated="serverTransaction = itemTransactionView($event)"
          />
          <section v-else-if="actions.length || actionError || nextStep" class="detail-card" aria-labelledby="transaction-actions">
            <h2 id="transaction-actions" ref="actionsHeading" tabindex="-1">取引の操作</h2>
            <p v-if="nextStep" class="next-step">{{ nextStep }}</p>
            <div v-if="actions.length" class="action-row">
              <button
                v-for="action in actions"
                :key="action"
                type="button"
                :class="action === 'approved' || action === 'completed' ? 'primary-button' : 'secondary-button'"
                :disabled="savingMeeting || updating"
                @click="askToChangeStatus(action)"
              >{{ transactionActions[action].label }}</button>
            </div>
            <p v-if="actionError && !pendingStatus" class="notice action-error" role="alert">{{ actionError }}</p>
          </section>

          <section class="detail-card" aria-labelledby="partner-title">
            <h2 id="partner-title">取引相手</h2>
            <div class="transaction-partner">
              <SellerAvatar :name="transaction.person" :src="transaction.avatarUrl || ''" decorative/>
              <div>
                <strong>{{ transaction.person }}さん</strong>
                <p>{{ transaction.direction === 'incoming' ? '申請者' : '出品者' }}</p>
              </div>
              <button v-if="transaction.partnerUid" ref="contactButton" type="button" class="transaction-contact"
                aria-haspopup="dialog" @click="contactOpen = true">
                <ItemFactIcon name="message" :size="18"/>
                <span>問い合わせる</span>
              </button>
            </div>
            <ContactMemberDialog v-if="contactOpen && transaction.partnerUid" v-model:draft="contactDraft"
              :partner-uid="transaction.partnerUid" :partner-name="transaction.person"
              :partner-avatar-url="transaction.avatarUrl" @close="closeContact"/>
          </section>

          <TransactionProgress :transaction="transaction" :shipments="shipments"/>
        </div>
      </div>

      <dialog ref="confirmation" class="confirmation" aria-labelledby="confirmation-title"
              aria-describedby="confirmation-description" @cancel.prevent="!updating && confirmation.close()" @close="pendingStatus = ''">
        <h2 id="confirmation-title">{{ pendingAction && pendingAction.title }}</h2>
        <p id="confirmation-description">
          {{ requiresCandidates ? '受け渡しの候補を提示します。申請者が日時を一つ選ぶと、予定が確定します。'
            : pendingAction && pendingAction.description }}
        </p>
        <div v-if="requiresCandidates" class="candidate-form validated-form">
          <label>
            <span class="field-label-with-requirement">待ち合わせ場所<FieldRequirement/></span>
            <input v-model="draftPlace" maxlength="256" required :disabled="updating" placeholder="例：駅の改札前"
              :aria-invalid="fieldErrors.place ? true : undefined"
              :aria-describedby="fieldErrors.place ? 'candidate-place-error' : undefined"
              @input="clearFieldError('place')">
            <span v-if="fieldErrors.place" id="candidate-place-error" class="form-field-error" role="alert">{{ fieldErrors.place }}</span>
          </label>
          <template v-for="(_, index) in draftDates" :key="index">
            <div class="candidate-date">
              <label>
                <span class="field-label-with-requirement">候補{{ index + 1 }}<FieldRequirement/></span>
                <input v-model="draftDates[index]" type="datetime-local" required :disabled="updating"
                  :aria-invalid="fieldErrors[index] ? true : undefined"
                  :aria-describedby="fieldErrors[index] ? 'candidate-date-error-' + index : undefined"
                  @input="clearFieldError(index)">
              </label>
              <button v-if="draftDates.length > 1" class="secondary-button" type="button" :disabled="updating"
                      @click="removeCandidate(index)">削除</button>
            </div>
            <p v-if="fieldErrors[index]" :id="'candidate-date-error-' + index" class="form-field-error" role="alert">{{ fieldErrors[index] }}</p>
          </template>
          <button v-if="draftDates.length < 3" class="secondary-button add-candidate" type="button"
                  :disabled="updating" @click="draftDates.push('')">候補日時を追加</button>
        </div>
        <div v-if="requiresSellerAddress" class="candidate-form validated-form">
          <label for="seller-shipping-address">
            <span class="field-label-with-requirement">受け取り先の住所<FieldRequirement/></span>
            <textarea id="seller-shipping-address" v-model="draftSellerAddress" rows="3" maxlength="512"
              required :disabled="updating" placeholder="郵便番号、都道府県、市区町村、番地、建物名・部屋番号"
              :aria-invalid="fieldErrors.sellerAddress ? true : undefined"
              :aria-describedby="fieldErrors.sellerAddress ? 'seller-address-help seller-address-error' : 'seller-address-help'"
              @input="clearFieldError('sellerAddress')"/>
          </label>
          <span v-if="fieldErrors.sellerAddress" id="seller-address-error" class="form-field-error" role="alert">{{ fieldErrors.sellerAddress }}</span>
          <p id="seller-address-help" class="seller-address-help">承認すると、この住所が申請者に共有されます。</p>
        </div>
        <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>
        <div class="action-row">
          <button class="secondary-button" type="button" autofocus :disabled="updating" @click="confirmation.close()">戻る</button>
          <button class="primary-button" type="button" :disabled="updating" @click="confirmStatus" :aria-busy="updating">
            <LoadingButtonContent :loading="updating">{{ pendingAction && pendingAction.confirm }}</LoadingButtonContent>
          </button>
        </div>
      </dialog>

      <dialog ref="meetingConfirmation" class="confirmation" aria-labelledby="meeting-confirmation-title"
              @cancel.prevent="!savingMeeting && meetingConfirmation.close()" @close="proposedCandidate = null">
        <h2 id="meeting-confirmation-title">受け渡し日時を確定しますか？</h2>
        <dl v-if="proposedCandidate" class="transaction-facts">
          <div><dt>日時</dt><dd><time :datetime="proposedCandidate.timestamp">{{ proposedCandidate.dateLabel }}</time></dd></div>
          <div><dt>待ち合わせ場所</dt><dd>{{ proposedCandidate.place }}</dd></div>
        </dl>
        <p v-if="meetingError" class="action-error" role="alert">{{ meetingError }}</p>
        <div class="action-row">
          <button class="secondary-button" type="button" autofocus :disabled="savingMeeting"
                  @click="meetingConfirmation.close()">戻る</button>
          <button class="primary-button" type="button" :disabled="savingMeeting || !proposedCandidate" @click="selectMeeting" :aria-busy="savingMeeting">
            <LoadingButtonContent :loading="savingMeeting">受け渡し日時を確定する</LoadingButtonContent>
          </button>
        </div>
      </dialog>
    </template>

    <template v-else-if="status === 'loading'">
      <span class="visually-hidden" role="status">取引詳細を読み込み中…</span>
      <div class="detail-panels" aria-hidden="true">
        <div v-for="panel in 2" :key="panel" class="detail-card detail-skeleton"><span/><span/><span/></div>
      </div>
    </template>
    <section v-else-if="status === 'refresh-error'" class="detail-card">
      <h2 role="alert">最新の取引状況を確認できませんでした</h2>
    </section>
    <section v-else-if="status === 'missing'" class="detail-card">
      <h2>取引が見つかりません</h2>
      <p class="notice">取引一覧から項目を選び直してください。</p>
    </section>
  </div>
</template>

<style scoped>
.transaction-detail {
  max-width: 1100px;
  margin-inline: auto;
}

.back-link {
  display: inline-flex;
  gap: 7px;
  margin-bottom: 10px;
  color: var(--reloop-green);
  font-size: .87rem;
  text-decoration: none;
}

h1 {
  margin: 0;
  font-size: clamp(1.55rem, 3vw, 2.15rem);
  font-weight: 750;
}

h2 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}

.detail-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  padding: clamp(15px, 2.5vw, 24px);
  border-radius: 14px;
  background: #e8f1e5;
}

.detail-header p,
.next-step {
  display: inline-block;
  margin-top: 12px;
  color: var(--reloop-green);
  text-decoration: none;
}

.transaction-partner p {
  margin: 6px 0 0;
  color: var(--reloop-muted);
  font-size: .85rem;
}

.detail-panels,
.detail-column {
  display: grid;
  gap: 14px;
}

.detail-panels {
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  align-items: start;
}

.detail-card {
  min-width: 0;
  padding: clamp(15px, 2.5vw, 24px);
  border-radius: 14px;
  background: #fff;
}

.action-error {
  color: #983e39;
}

.confirmation .action-row {
  justify-content: flex-end;
}

.confirmation button:disabled {
  opacity: .55;
}

.application-message {
  margin-bottom: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.detail-skeleton {
  display: grid;
  gap: 14px;
}

.detail-skeleton span {
  width: 65%;
  height: 14px;
  border-radius: 6px;
  background: #e8efe7;
}

.detail-skeleton span:first-child {
  width: 38%;
  height: 22px;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
}

.transaction-partner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 13px;
}

.transaction-contact {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  gap: 6px;
  margin-inline-start: auto;
  padding: 6px 10px;
  border: 1px solid #b7d2c0;
  border-radius: 9px;
  background: #fff;
  color: var(--reloop-green);
}

.transaction-contact:hover {
  background: #edf5eb;
}

.transaction-partner p {
  margin-top: 1px;
}

.item-link {
  display: grid;
  grid-template-columns: clamp(76px, 10vw, 122px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 9px;
  border-radius: 9px;
  background: #f5f8f3;
  color: var(--reloop-ink);
  text-decoration: none;
}

.item-link strong {
  display: block;
  font-size: clamp(1rem, 1.4vw, 1.2rem);
  overflow-wrap: anywhere;
}

.trade-type {
  display: block;
  margin-bottom: 2px;
  color: var(--reloop-green);
  font-size: .75rem;
  font-weight: 650;
}

.item-link:hover {
  color: var(--reloop-ink);
}

.item-cover {
  overflow: hidden;
  border-radius: 7px;
}

.item-link p,
.notice {
  margin: 4px 0 0;
  color: var(--reloop-muted);
  font-size: .84rem;
}

.item-arrow {
  padding-inline-end: 5px;
  color: var(--reloop-green);
}

.transaction-facts {
  display: grid;
  gap: 6px;
  margin: 12px 0 0;
}

.transaction-facts div {
  display: grid;
  grid-template-columns: minmax(6.5em, 1fr) minmax(0, 2fr);
  gap: 10px;
  font-size: .88rem;
}

.exchange-item {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e7ede6;
}

.exchange-item h3 {
  margin: 0;
  font-size: .94rem;
  font-weight: 700;
}

dt { color: var(--reloop-muted); }
dd { margin: 0; overflow-wrap: anywhere; }

.shipping-address {
  white-space: pre-wrap;
}

.action-row { margin-top: 12px; }

.primary-button,
.secondary-button {
  min-height: 41px;
  padding: 7px 11px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  background: #fff;
  color: var(--reloop-ink);
  font-size: .85rem;
}

.primary-button {
  border-color: var(--reloop-green);
  background: var(--reloop-green);
  color: #fff;
}

.primary-button:hover { background: var(--reloop-green-hover); }
.secondary-button:hover { background: #f3f6f1; }
.notice { margin-top: 10px; }

.confirmation {
  width: min(calc(100% - 32px), 420px);
  padding: 22px;
  border: 0;
  border-radius: 14px;
}

.confirmation p {
  margin: 8px 0 0;
  color: var(--reloop-muted);
}

.confirmation .action-error {
  color: #983e39;
}

.candidate-form {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.candidate-form label {
  display: grid;
  gap: 4px;
}

.candidate-date {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.candidate-date label {
  flex: 1;
  min-width: 0;
}

.candidate-form input,
.candidate-form textarea {
  width: 100%;
  min-height: 41px;
  padding: 8px;
  border: 1px solid var(--reloop-control-border);
  border-radius: 8px;
  font: inherit;
}

.candidate-form textarea {
  resize: vertical;
}

.seller-address-help {
  margin: 0;
  color: var(--reloop-placeholder);
  font-size: .84rem;
}

.candidate-loading {
  margin-top: 10px;
}

.candidate-placeholder {
  display: block;
  height: 14px;
  border-radius: 6px;
  background: #e8efe7;
}

.candidate-place-placeholder {
  width: min(190px, 70%);
}

.candidate-time-placeholder {
  width: min(135px, 48%);
}

.candidate-action-placeholder {
  width: 100px;
  height: 40px;
  border-radius: 8px;
}

.candidate-options {
  display: grid;
  gap: 8px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.candidate-options li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.candidate-options button:disabled {
  opacity: .55;
}

.add-candidate {
  justify-self: start;
}

.confirmation::backdrop { background: #1b332573; }

@media (max-width: 900px) {
  .detail-panels { grid-template-columns: minmax(0, 1fr); }
}

</style>
