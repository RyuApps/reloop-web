import { transactionSamples } from './transactionSamples';
import { allowedTransactionStatuses } from './transactionWorkflow';

export default {
  namespaced: true,
  state: () => ({ entries: transactionSamples.map((transaction) => ({ ...transaction })) }),
  mutations: {
    changeStatus(state, { id, status }) {
      const transaction = state.entries.find((entry) => entry.id === id);
      if (transaction && allowedTransactionStatuses(transaction).includes(status)) transaction.status = status;
    },
    saveHandover(state, { id, dateTime, place }) {
      const transaction = state.entries.find((entry) => entry.id === id);
      if (transaction && transaction.status === 'approved' && dateTime && Number.isFinite(Date.parse(dateTime)) && place.trim()) {
        transaction.handover = { dateTime, place: place.trim() };
      }
    },
  },
};
