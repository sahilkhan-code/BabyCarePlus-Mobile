import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/apiClients';

const STORAGE_KEY = 'OFFLINE_MUTATION_QUEUE';

const readQueue = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

const writeQueue = async (items) => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

export const canQueueRequest = (data) => {
  // File uploads are not reliably serializable in AsyncStorage queue.
  const tag = data && Object.prototype.toString.call(data);
  return tag !== '[object FormData]';
};

export async function enqueueOfflineMutation(mutation) {
  const queue = await readQueue();
  const next = [
    ...queue,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      ...mutation,
    },
  ];
  await writeQueue(next);
  return next.length;
}

export async function getOfflineQueueCount() {
  const queue = await readQueue();
  return queue.length;
}

export async function flushOfflineQueue() {
  const queue = await readQueue();
  if (!queue.length) return { synced: 0, failed: 0 };

  const pending = [...queue];
  const failed = [];
  let synced = 0;

  while (pending.length) {
    const req = pending.shift();
    try {
      await apiClient.request({
        method: req.method,
        url: req.url,
        data: req.data,
        hideLoader: true,
      });
      synced += 1;
    } catch {
      failed.push(req, ...pending);
      break;
    }
  }

  await writeQueue(failed);
  return { synced, failed: failed.length };
}

