
import axios from 'axios';
import { authToken } from '../context/AuthContext';
import { BASE_URL } from '../utils/constants';
import eventBus from '../utils/eventBus';

const apiClient = axios.create({
  baseURL: `${BASE_URL}/api`,
});

/* ---------------- REQUEST INTERCEPTOR ---------------- */
apiClient.interceptors.request.use(
  (config) => {
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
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

    return Promise.reject({
      status: error.response.status,
      message:
        error.response.data?.message ||
        error.response.data?.error ||
        'Something went wrong',
    });
  }
);

export default apiClient;
