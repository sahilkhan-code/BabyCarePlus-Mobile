
import axios from 'axios';
import { getDeviceTimezone } from '../utils/medicineTimeUtils';
import { getAuth, saveAuth } from '../utils/storage';
import { BASE_URL } from '../utils/constants';
import eventBus from '../utils/eventBus';

const apiClient = axios.create({
  baseURL: `${BASE_URL}/api`,
});

let refreshPromise = null;

export const refreshSessionToken = async (failedToken) => {
  const current = getAuth();
  if (!current) throw new Error('Signed out');
  if (failedToken !== current.token) return current.token;
  if (refreshPromise?.session === current) return refreshPromise.promise;

  const promise = axios.post(
    `${BASE_URL}/api/auth/refresh`,
    { refreshToken: current.refreshToken },
    { timeout: 15000 }
  ).then(async response => {
    if (getAuth() !== current) throw new Error('Session changed');
    const { token, refreshToken, profilePic } = response.data.data;
    const user = profilePic === undefined ? current.user : { ...current.user, profilePic };
    await saveAuth(user, token, refreshToken);
    if (getAuth()?.token !== token) throw new Error('Session changed');
    eventBus.emit('AUTH_REFRESHED', token);
    return token;
  }).catch(error => {
    if (getAuth() === current && error.response?.status === 401) {
      eventBus.emit('AUTH_UNAUTHORIZED');
    }
    throw error;
  }).finally(() => {
    if (refreshPromise?.session === current) refreshPromise = null;
  });

  refreshPromise = { session: current, promise };
  return promise;
};

/* ---------------- REQUEST INTERCEPTOR ---------------- */
apiClient.interceptors.request.use(
  async (config) => {
    const current = getAuth();
    if (config.authUserId && config.authUserId !== current?.user.id) {
      throw new Error('Account changed');
    }
    const token = current?.token;
    config.authUserId = current?.user.id;
    if (token) {
      config.headers = config.headers || {};
      const timeZone = getDeviceTimezone();
      if (timeZone) config.headers['X-Time-Zone'] = timeZone;
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (!config.hideLoader) {
      eventBus.emit('SHOW_LOADER', config.loaderMessage || 'Please wait...');
    }

    return config;
  },
  (error) => {
    eventBus.emit('HIDE_LOADER');
    return Promise.reject(error);
  }
);

/* ---------------- RESPONSE INTERCEPTOR ---------------- */
apiClient.interceptors.response.use(
  (response) => {
    eventBus.emit('HIDE_LOADER');
    return response;
  },
  (error) => {
    eventBus.emit('HIDE_LOADER');
    if (!error.response) {
      return Promise.reject({
        status: null,
        message: 'Network error. Please check your internet connection.',
      });
    }

    const status = error.response.status;
    const config = error.config;
    if (status === 401 && config?.authUserId && config.authUserId === getAuth()?.user.id && !config._retry) {
      config._retry = true;
      const previous = config.headers.Authorization.replace(/^Bearer\s+/i, '');
      return refreshSessionToken(previous).then(() => apiClient(config));
    }

    return Promise.reject({
      status,
      message:
        error.response.data?.message ||
        error.response.data?.error ||
        'Something went wrong',
    });
  }
);

export default apiClient;
