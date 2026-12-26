import moment from 'moment';
import { get, post, put, patch, del } from './apiHandler';
import { API_URL } from './apiUrls';

const API = {
  dashboard: {
    get: (childId) => get(`/dashboard/${childId}`, { hideLoader: true }),
  },
  user: {
    login: (data) => post(API_URL.login, data),

    register: (formData) =>
      post(API_URL.register, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }),

    logout: pushToken => post(API_URL.logout, { pushToken }, { timeout: 5000, hideLoader: true }),

    googleLogin: (data) => post('/auth/google', data),

    forgotPassword: (email) =>
      post('/auth/forgot-password', { email }),

    resetPassword: (payload) =>
      post('/auth/reset-password', payload),

    updatePhoto: data => patch('/user/photo', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

    getPreferences: async () => {
      const res = await get('/user/preferences');
      return res.success ? { ...res, data: res.data?.data ?? res.data } : res;
    },
    updatePreferences: (data) => patch('/user/preferences', data),
    deleteAccount: (confirmationText) => del('/user/delete-account', { data: { confirmationText } }),
    exportData: () => get('/user/export'),
  },

  /* ---------------- CHILDREN ---------------- */

  children: {
    list: async () => {
      const res = await get(API_URL.children, { hideLoader: true });
      if (!res.success) return res;
      const rows = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : [];
      return { success: true, data: rows };
    },

    add: (formData) =>
      post(API_URL.children, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }),

    update: (id, data, options = {}) =>
      patch(
        `${API_URL.children}/${id}`,
        data,
        options.multipart
          ? {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
          : {}
      ),

    delete: (id) => del(`/children/${id}`),
    getMessages: (childId) => get(`/children/${childId}/messages`, { hideLoader: true }),
    sendMessage: (childId, message) => post(`/children/${childId}/messages`, { message }),
    members: (childId) => get(`/children/${childId}/members`, { hideLoader: true }),
    invite: (childId, payload) => post(`/children/${childId}/invites`, payload),
    updateMemberRole: (childId, memberUserId, payload) =>
      patch(`/children/${childId}/members/${memberUserId}`, payload),
    removeMember: (childId, memberUserId) => del(`/children/${childId}/members/${memberUserId}`),
    acceptInvite: (token) => post('/children/invites/accept', { token }),
  },

  /* ---------------- GROWTH ---------------- */

  growth: {
    get: (childId) => get(API_URL.growth(childId), { hideLoader: true }),
    add: (data) => post('/growth', data),
    update: (id, data) => put(`/growth/${id}`, data),
    delete: (id) => del(`/growth/${id}`),
  },

  /* ---------------- VACCINE ---------------- */

  vaccine: {
    get: (childId) => get(`/vaccines/${childId}`, { hideLoader: true }),
    catalog: (childId, query = '') =>
      get(
        `/vaccines/catalog/${childId}${query ? `?q=${encodeURIComponent(query)}` : ''}`,
        { hideLoader: true }
      ),
    add: (data) => post('/vaccines', data),
    markTaken: (id) => patch(`/vaccines/${id}/taken`),
    update: (id, data) => put(`/vaccines/${id}`, data),
    delete: (id) => del(`/vaccines/${id}`),
  },

  /* ---------------- NOTES ---------------- */

  notes: {
    get: (childId = null) => get(`${API_URL.notes}${childId ? `?childId=${childId}` : ''}`, { hideLoader: true }),
    add: (data) => post(API_URL.notes, data),
    update: (id, data) => put(`/notes/${id}`, data),
    delete: (id) => del(`/notes/${id}`),
  },

  /* ---------------- REMINDERS ---------------- */

  reminders: {
    get: () => get(API_URL.reminders, { hideLoader: true }),
    add: (data) => post(API_URL.reminders, data),
    update: (id, data) => put(`/reminders/${id}`, data),
    toggleDone: (id) => patch(`/reminders/${id}/done`),
    delete: (id) => del(`/reminders/${id}`),
  },

  /* ---------------- SUPPORT ---------------- */

  support: {
    contactUs: (data) =>
      post('/support/contact-us', data),

    featureRequest: (data) =>
      post('/support/feature-request', data),
  },

  /* ================= FEEDING ================= */

  feeding: {
    start: (data) => post('/feeding/start', data, { hideLoader: true }),

    discard: (id, childId) => del('/feeding/' + id + '?activeOnly=true&childId=' + childId),
    stop: (data) => post('/feeding/stop', data, { loaderMessage: 'Saving record...' }),

    getDay: (childId) => get(`/feeding/day/${childId}`),

    getActive: (childId) => get(`/feeding/active/${childId}`, { hideLoader: true }),


    getRange: (childId, fromDate, toDate) => {
      const from = fromDate
        ? moment(fromDate).startOf('day').toISOString()
        : null;

      const to = toDate
        ? moment(toDate).endOf('day').toISOString()
        : null;

      let url = `/feeding/range/${childId}`;

      const query = [];
      if (from) query.push(`from=${encodeURIComponent(from)}`);
      if (to) query.push(`to=${encodeURIComponent(to)}`);

      if (query.length) {
        url += `?${query.join('&')}`;
      }

      return get(url);
    },

    manualAdd: (payload) => post('/feeding/manual', payload, { loaderMessage: 'Saving record...' }),

    update: (id, data) => put(`/feeding/${id}`, data, { loaderMessage: 'Updating record...' }),

    delete: (id) => del(`/feeding/${id}`, { loaderMessage: 'Deleting record...' }),
  },

  /* ================= SLEEP ================= */

  sleep: {
    start: (data) => post('/sleep/start', data, { hideLoader: true }),

    discard: (id, childId) => del('/sleep/' + id + '?activeOnly=true&childId=' + childId),
    stop: (data) => post('/sleep/stop', data, { loaderMessage: 'Saving record...' }),

    getDay: (childId) => get(`/sleep/day/${childId}`),

    getRange: (childId, fromDate, toDate) => {
      const from = fromDate
        ? moment(fromDate).startOf('day').toISOString()
        : null;

      const to = toDate
        ? moment(toDate).endOf('day').toISOString()
        : null;

      let url = `/sleep/range/${childId}`;

      const query = [];
      if (from) query.push(`from=${encodeURIComponent(from)}`);
      if (to) query.push(`to=${encodeURIComponent(to)}`);

      if (query.length) {
        url += `?${query.join('&')}`;
      }

      return get(url);
    },

    manualAdd: (payload) => post('/sleep/manual', payload, { loaderMessage: 'Saving record...' }),

    update: (id, data) => put(`/sleep/${id}`, data, { loaderMessage: 'Updating record...' }),

    delete: (id) => del(`/sleep/${id}`, { loaderMessage: 'Deleting record...' }),
  },
  /* ================= DIAPER ================= */

  diaper: {

    // GET RANGE (for history screen)
    getRange: (childId, fromDate, toDate) => {
      const from = fromDate
        ? moment(fromDate).startOf('day').toISOString()
        : null;

      const to = toDate
        ? moment(toDate).endOf('day').toISOString()
        : null;

      let url = `/diaper/range?childId=${childId}`;

      const query = [];
      if (from) query.push(`from=${encodeURIComponent(from)}`);
      if (to) query.push(`to=${encodeURIComponent(to)}`);

      if (query.length) {
        url += `&${query.join('&')}`;
      }

      return get(url);
    },

    manualAdd: (payload) => post('/diaper', payload),

    // UPDATE
    update: (id, data) => put(`/diaper/${id}`, data),

    // DELETE
    delete: (id) => del(`/diaper/${id}`),
  },
  babyWeeksData: {
    get: () => get(`/baby-weeks`),
  },
  app: {
    version: () => get('/app/version'),
  },
  notifications: {
    registerToken: (data, config = {}) => post('/notifications/register-token', data, config),
    sendCustom: (data) => post('/notifications/send-custom', data),
  },
  medicines: {
    getByChild: (childId) => get(`/children/${childId}/medicines`, { hideLoader: true }),
    getToday: (childId) => get(`/children/${childId}/medicines/today`, { hideLoader: true }),
    getHistory: (childId, page = 1, limit = 20) =>
      get(`/children/${childId}/medicines/history?page=${page}&limit=${limit}`, { hideLoader: true }),
    create: (payload) => post('/medicines', payload, { loaderMessage: 'Saving medicine...' }),
    updateDose: (doseId, payload) => patch(`/doses/${doseId}`, payload, { loaderMessage: 'Updating dose...' }),
    snoozeDose: (doseId, minutes = 30) => post(`/doses/${doseId}/snooze`, { minutes }),
  },

};

export default API;
