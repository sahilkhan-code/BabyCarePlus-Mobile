import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/apiClients';
import { getAuth } from '../utils/storage';
import eventBus from '../utils/eventBus';

const STORAGE_KEY = 'OFFLINE_MUTATION_QUEUE';
const keyFor = userId => STORAGE_KEY + ':' + userId;
const currentId = () => getAuth()?.user.id;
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

export function enqueueOfflineMutation({ method, url, data }) {
  const userId = currentId();
  return serialize(async () => {
    if (!userId || !canQueueRequest(method, url, data)) throw new Error('This action needs an internet connection.');
    const key = keyFor(userId);
    const queue = await readQueue(key);
    queue.push({ method, url, data });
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

export function flushOfflineQueue() {
  const userId = currentId();
  return serialize(async () => {
    if (!userId) return { synced: 0, failed: 0 };
    const key = keyFor(userId);
    const queue = await readQueue(key);
    let synced = 0;
    while (queue.length && userId === currentId()) {
      const { method, url, data } = queue[0];
      if (!canQueueRequest(method, url, data)) break;
      try {
        await apiClient.request({ method, url, data, hideLoader: true, authUserId: userId });
      } catch {
        break;
      }
      queue.shift();
      await AsyncStorage.setItem(key, JSON.stringify(queue));
      synced += 1;
    }
    return { synced, failed: queue.length };
  });
}
