import { del, get, post, patch } from './apiHandler';

const medicineApi = {
  getMedicines: (childId) => get(`/children/${childId}/medicines`, { hideLoader: true }),
  getToday: (childId) => get(`/children/${childId}/medicines/today`, { hideLoader: true }),
  getHistory: (childId, page = 1, limit = 20) =>
    get(`/children/${childId}/medicines/history?page=${page}&limit=${limit}`, { hideLoader: true }),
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
