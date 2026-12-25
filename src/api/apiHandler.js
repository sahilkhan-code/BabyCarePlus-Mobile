import apiClient from './apiClients';
import NetInfo from '@react-native-community/netinfo';
import { enqueueOfflineMutation, currentId } from '../services/offlineQueueService';
import { showAlert } from '../context/AlertContext';
import { analyticsEvents } from '../services/analyticsService';
import { recordError } from '../services/crashService';
import { resolveMutationEvent } from '../utils/apiEventMap';

const isNetworkUnavailable = async () => {
  const state = await NetInfo.fetch();
  return !(state.isConnected && (state.isInternetReachable ?? true));
};

const queueMutation = async (method, url, data, owner) => {
  try {
    const pending = await enqueueOfflineMutation({ method, url, data }, owner);
    showAlert({
      title: 'Saved offline',
      message: 'Waiting to sync when you are online. Pending changes: ' + pending,
    });
    return { success: false, queued: true, data: { queued: true, pending } };
  } catch (error) {
    return { success: false, error: error.message || 'Could not save offline.', status: null };
  }
};

const trackMutation = (method, url, status, queued = false) => {
  const resolved = resolveMutationEvent(url);
  if (!resolved) return;

  analyticsEvents.apiMutation({
    action: `${method}_${resolved.action}`,
    entity: resolved.entity,
    status,
    queued,
  });
};

const trackFailure = (method, url, error) => {
  recordError(error, {
    area: 'api_handler',
    method: String(method || '').toUpperCase(),
    url,
    status: error?.status ?? 'unknown',
  });
};

export const get = async (url, config = {}) => {
  try {
    const res = await apiClient.get(url, config);
    return { success: true, data: res.data };
  } catch (e) {
    trackFailure('get', url, e);
    return { success: false, error: e.message, status: e.status };
  }
};

export const post = async (url, data, config = {}) => {
  const owner = currentId();
  const offline = await isNetworkUnavailable();
  if (owner !== currentId()) return { success: false, error: 'Account changed. Please retry.' };
  if (offline) {
    const queuedRes = await queueMutation('post', url, data, owner);
    trackMutation('post', url, queuedRes.queued ? 'queued' : 'failed', !!queuedRes.queued);
    return queuedRes;
  }

  try {
    const res = await apiClient.post(url, data, { ...config, authUserId: owner });
    trackMutation('post', url, 'success');
    return { success: true, data: res.data };
  } catch (error) {
    trackMutation('post', url, 'failed');
    trackFailure('post', url, error);
    return {
      success: false,
      error: error.message || 'Something went wrong',
      status: error.status ?? null,
    };
  }
};


export const patch = async (url, data, config = {}) => {
  const owner = currentId();
  const offline = await isNetworkUnavailable();
  if (owner !== currentId()) return { success: false, error: 'Account changed. Please retry.' };
  if (offline) {
    const queuedRes = await queueMutation('patch', url, data, owner);
    trackMutation('patch', url, queuedRes.queued ? 'queued' : 'failed', !!queuedRes.queued);
    return queuedRes;
  }

  try {
    const res = await apiClient.patch(url, data, { ...config, authUserId: owner });
    trackMutation('patch', url, 'success');
    return { success: true, data: res.data };
  } catch (error) {
    trackMutation('patch', url, 'failed');
    trackFailure('patch', url, error);
    return {
      success: false,
      error: error.message || error.response?.data?.message || 'Something went wrong',
      status: error.status ?? error.response?.status ?? null,
    };
  }
};

/* ---------- DELETE ---------- */
export const del = async (url, config = {}) => {
  const owner = currentId();
  const offline = await isNetworkUnavailable();
  if (owner !== currentId()) return { success: false, error: 'Account changed. Please retry.' };
  if (offline) {
    const queuedRes = await queueMutation('delete', url, config?.data || null, owner);
    trackMutation('delete', url, queuedRes.queued ? 'queued' : 'failed', !!queuedRes.queued);
    return queuedRes;
  }

  try {
    const res = await apiClient.delete(url, { ...config, authUserId: owner });
    trackMutation('delete', url, 'success');
    return { success: true, data: res.data };
  } catch (error) {
    trackMutation('delete', url, 'failed');
    trackFailure('delete', url, error);
    return {
      success: false,
      error: error.message || error.response?.data?.message || 'Something went wrong',
      status: error.status ?? error.response?.status ?? null,
    };
  }
};

export const put = async (url, data, config = {}) => {
  const owner = currentId();
  const offline = await isNetworkUnavailable();
  if (owner !== currentId()) return { success: false, error: 'Account changed. Please retry.' };
  if (offline) {
    const queuedRes = await queueMutation('put', url, data, owner);
    trackMutation('put', url, queuedRes.queued ? 'queued' : 'failed', !!queuedRes.queued);
    return queuedRes;
  }

  try {
    const res = await apiClient.put(url, data, { ...config, authUserId: owner });
    trackMutation('put', url, 'success');
    return { success: true, data: res.data };
  } catch (error) {
    trackMutation('put', url, 'failed');
    trackFailure('put', url, error);
    return {
      success: false,
      error: error.message || error.response?.data?.message || 'Something went wrong',
      status: error.status ?? error.response?.status ?? null,
    };
  }
};
