import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/apiClients';
import { getAuth } from '../utils/storage';
import eventBus from '../utils/eventBus';

const STORAGE_KEY = 'OFFLINE_MUTATION_QUEUE';
const keyFor = userId => STORAGE_KEY + ':' + userId;
export const currentId = () => getAuth()?.user.id;
// Unique retry labels, never used for authentication.
const newRequestId = () => [Date.now(), Math.random(), Math.random()].map(n => n.toString(36).replace('.', '')).join('-');
let pending = Promise.resolve();

const serialize = task => {
  const result = pending.then(task);
  pending = result.catch(() => {});
  return result;
};

const readQueue = async key => {
  const raw = await AsyncStorage.getItem(key);
  const items = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(items)) throw new Error('Unable to read offline work');
  return items;
};

// Older queues have no reliable owner. Never replay those entries into a new account.
export async function sanitizeLegacyQueue() {
  const items = await readQueue(STORAGE_KEY);
  if (!items.length) return;
  const safe = items.filter(item => !/^\/(auth|user|notifications|children)(\/|$)/.test(item.url));
  if (safe.length) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
  else await AsyncStorage.removeItem(STORAGE_KEY);
}

export const canQueueRequest = (method, url, data) => {
  if ((typeof FormData !== 'undefined' && data instanceof FormData) ||
      Object.prototype.toString.call(data) === '[object FormData]') return false;
  if (method === 'post') return /^\/(notes|reminders|diaper|feeding\/manual|sleep\/manual)$/.test(url);
  return (method === 'put' || method === 'delete') &&
    /^\/(notes|reminders|diaper|feeding|sleep)\/\d+$/.test(url);
};

export function enqueueOfflineMutation({ method, url, data }, userId = currentId()) {
  return serialize(async () => {
    if (!userId || !canQueueRequest(method, url, data)) throw new Error('This action needs an internet connection.');
    if (currentId() !== userId) throw new Error('Account changed. Please try again.');
    const key = keyFor(userId);
    const queue = await readQueue(key);
    queue.push({ method, url, data, requestId: newRequestId() });
    await AsyncStorage.setItem(key, JSON.stringify(queue));
    eventBus.emit('QUEUE_CHANGED', { userId, count: queue.length });
    return queue.length;
  });
}

export const clearUserQueue = userId => serialize(() => AsyncStorage.removeItem(keyFor(userId)));

export async function getOfflineQueueCount() {
  const userId = currentId();
  return userId ? (await readQueue(keyFor(userId))).length : 0;
}

// Keep the alarm ID stable across offline restarts until the server assigns an ID.
export async function pendingReminderChanges() {
  const userId = currentId();
  const queue = userId ? await readQueue(keyFor(userId)) : [];
  if (currentId() !== userId) throw new Error('Account changed.');
  const changes = new Map();
  for (const { method, url, data, requestId } of queue) {
    if (method === 'post' && url === '/reminders' && requestId) {
      const id = 'pending-reminder-' + requestId;
      changes.set(id, { ...data, id });
    } else if (/^\/reminders\/\d+$/.test(url) && (method === 'put' || method === 'delete')) {
      const id = url.split('/')[2];
      changes.set(id, method === 'delete' ? { id, isDone: true } : { ...data, id });
    }
  }
  return changes;
}

export function flushOfflineQueue() {
  const userId = currentId();
  return serialize(async () => {
    if (!userId) return { synced: 0, failed: 0 };
    const key = keyFor(userId);
    const queue = await readQueue(key);
    let synced = 0;
    let remindersChanged = false;
    let retryable = false;
    const blocked = new Set();
    for (let index = 0; index < queue.length && userId === currentId();) {
      const entry = queue[index];
      const { method, url, data } = entry;
      if (!canQueueRequest(method, url, data) || (method !== 'post' && blocked.has(url))) {
        index += 1;
        continue;
      }
      // Persist the key before sending a legacy entry, including after a process restart.
      if (method === 'post' && !entry.requestId) {
        entry.requestId = newRequestId();
        await AsyncStorage.setItem(key, JSON.stringify(queue));
      }
      try {
        await apiClient.request({
          method, url, data, hideLoader: true, authUserId: userId, timeout: 15000,
          ...(method === 'post' && { headers: { 'Idempotency-Key': entry.requestId } }),
        });
      } catch (error) {
        if (method !== 'delete' || error.status !== 404) {
          if (![400, 403, 404, 409, 422].includes(error.status)) {
            retryable = error.status == null || error.status === 408 || error.status >= 500;
            break;
          }
          if (method !== 'post') blocked.add(url);
          index += 1;
          continue;
        }
      }
      if (url.startsWith('/reminders')) remindersChanged = true;
      queue.splice(index, 1);
      await AsyncStorage.setItem(key, JSON.stringify(queue));
      synced += 1;
    }
    return { synced, failed: queue.length, remindersChanged, retryable };
  });
}
