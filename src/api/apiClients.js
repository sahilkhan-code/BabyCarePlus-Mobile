
import axios from 'axios';
import EncryptedStorage from 'react-native-encrypted-storage';
import { authToken, setAuthToken } from '../context/AuthContext';
import { BASE_URL } from '../utils/constants';
import eventBus from '../utils/eventBus';

const apiClient = axios.create({
  baseURL: `${BASE_URL}/api`,
});

const API_DEBUG = {
  enabled: false,
};

let refreshPromise = null;

const normalizeHeaders = (headers) => {
  if (!headers) return {};
  const source =
    typeof headers.toJSON === 'function' ? headers.toJSON() : headers;
  const out = {};
  Object.entries(source).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      out[key] = String(value);
    }
  });
  return out;
};

const getFullUrl = (config) => {
  const base = config?.baseURL || apiClient.defaults.baseURL || '';
  const path = config?.url || '';
  try {
    return new URL(path, base).toString();
  } catch {
    return `${base}${path}`;
  }
};

const safeBodyForCurl = (data) => {
  if (data == null) return null;
  if (typeof data === 'string') return data;
  if (typeof FormData !== 'undefined' && data instanceof FormData) {
    return '[FormData omitted]';
  }
  try {
    return JSON.stringify(data);
  } catch {
    return '[Unserializable body]';
  }
};

const toCurl = (config) => {
  const method = String(config?.method || 'get').toUpperCase();
  const url = getFullUrl(config);
  const headers = normalizeHeaders(config?.headers);
  const headerParts = Object.entries(headers).map(
    ([key, value]) => `-H "${key}: ${String(value).replace(/"/g, '\\"')}"`
  );
  const body = safeBodyForCurl(config?.data);
  const bodyPart = body
    ? ` --data '${String(body).replace(/'/g, "'\\''")}'`
    : '';

  return `curl -X ${method} "${url}"${headerParts.length ? ` ${headerParts.join(' ')}` : ''}${bodyPart}`;
};

const logApi = (type, config, responseData) => {
  if (!API_DEBUG.enabled || !config) return;
  const url = getFullUrl(config);
  const curl = toCurl(config);
  console.log(url)
  console.log(responseData);
  console.log(curl);
};

const refreshSessionToken = async (failedToken) => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const storedToken = failedToken || authToken || (await EncryptedStorage.getItem('AUTH_TOKEN'));
      if (!storedToken) {
        throw new Error('No token available for refresh');
      }

      const res = await axios.post(
        `${BASE_URL}/api/auth/refresh`,
        {},
        {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        }
      );

      const nextToken = res?.data?.data?.token;
      if (!nextToken) {
        throw new Error('Token refresh response was invalid');
      }

      setAuthToken(nextToken);
      await EncryptedStorage.setItem('AUTH_TOKEN', nextToken);
      return nextToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

/* ---------------- REQUEST INTERCEPTOR ---------------- */
apiClient.interceptors.request.use(
  async (config) => {
    const token = authToken || (await EncryptedStorage.getItem('AUTH_TOKEN'));
    if (token) {
      config.headers = config.headers || {};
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
    logApi('SUCCESS', response.config, response.data);
    return response;
  },
  (error) => {
    eventBus.emit('HIDE_LOADER');
    logApi(
      'ERROR',
      error?.config,
      error?.response?.data || { message: error?.message || 'Request failed' }
    );

    if (!error.response) {
      return Promise.reject({
        status: null,
        message: 'Network error. Please check your internet connection.',
      });
    }

    const status = error.response.status;
    const hadAuthHeader = Boolean(error?.config?.headers?.Authorization);
    const isRefreshRequest = String(error?.config?.url || '').includes('/auth/refresh');

    if (status === 401 && hadAuthHeader && !isRefreshRequest && !error?.config?._retry) {
      const originalConfig = error.config;
      originalConfig._retry = true;

      return refreshSessionToken(originalConfig.headers.Authorization.replace(/^Bearer\s+/i, ''))
        .then((nextToken) => {
          originalConfig.headers = originalConfig.headers || {};
          originalConfig.headers.Authorization = `Bearer ${nextToken}`;
          return apiClient(originalConfig);
        })
        .catch(() => {
          eventBus.emit('AUTH_UNAUTHORIZED', {
            status,
            url: error?.config?.url || '',
          });
          return Promise.reject({
            status,
            message:
              error.response.data?.message ||
              error.response.data?.error ||
              'Session expired',
          });
        });
    }

    if (status === 401 && hadAuthHeader) {
      eventBus.emit('AUTH_UNAUTHORIZED', {
        status,
        url: error?.config?.url || '',
      });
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
