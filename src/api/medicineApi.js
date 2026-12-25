import { del, get, post, patch } from './apiHandler';

const medicineApi = {
  getAlerts: () => get('/medicines/alerts', { hideLoader: true }),
  getMedicines: (childId) => get(`/children/${childId}/medicines`, { hideLoader: true }),
  getToday: (childId) => get(`/children/${childId}/medicines/today`, { hideLoader: true }),
  getHistory: (childId, page, status, medicineId) =>
    get('/children/' + childId + '/medicines/history', {
      hideLoader: true,
      params: { page, limit: 50, status: status === 'ALL' ? undefined : status, medicineId: medicineId || undefined },
    }),
  createMedicine: (payload, options = {}) =>
    post('/medicines', payload, {
      loaderMessage: 'Saving medicine...',
      ...(options.multipart
        ? {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        : {}),
    }),
  updateMedicine: (medicineId, payload, options = {}) =>
    patch(`/medicines/${medicineId}`, payload, {
      loaderMessage: 'Updating medicine...',
      ...(options.multipart
        ? {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        : {}),
    }),
  deleteMedicine: (medicineId) => del(`/medicines/${medicineId}`, { loaderMessage: 'Deleting medicine...' }),
  updateDose: (doseId, payload) => patch(`/doses/${doseId}`, payload, { loaderMessage: 'Updating dose...' }),
  snoozeDose: (doseId, minutes = 30) => post(`/doses/${doseId}/snooze`, { minutes }),
  deleteDose: (doseId) => del(`/doses/${doseId}`, { loaderMessage: 'Deleting dose record...' }),
};

export default medicineApi;
