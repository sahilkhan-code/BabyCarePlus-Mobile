import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../src/api/apiClients';
import { getAuth } from '../src/utils/storage';
import {
  enqueueOfflineMutation, flushOfflineQueue, getOfflineQueueCount, pendingReminderChanges,
} from '../src/services/offlineQueueService';

jest.mock('../src/api/apiClients', () => ({ request: jest.fn() }));
jest.mock('../src/utils/storage', () => ({ getAuth: jest.fn() }));

beforeEach(async () => {
  await AsyncStorage.clear();
  api.request.mockReset().mockResolvedValue({});
  getAuth.mockReturnValue({ user: { id: 11 } });
});

test('a lost reply reuses a persisted key, while identical new entries are distinct', async () => {
  const post = { method: 'post', url: '/notes', data: { title: 'QA' } };
  await Promise.all([enqueueOfflineMutation(post), enqueueOfflineMutation(post)]);
  api.request.mockRejectedValueOnce({ status: null });
  expect((await flushOfflineQueue()).failed).toBe(2);
  await flushOfflineQueue();
  const keys = api.request.mock.calls.map(([config]) => config.headers['Idempotency-Key']);
  expect(keys[0]).toEqual(expect.any(String));
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

test('denied updates retain order without blocking a different record', async () => {
  for (const id of [10, 10, 11]) {
    await enqueueOfflineMutation({ method: 'put', url: '/notes/' + id, data: { title: 'QA' } });
  }
  api.request.mockRejectedValueOnce({ status: 403 });
  expect(await flushOfflineQueue()).toMatchObject({ synced: 1, failed: 2 });
  expect(api.request.mock.calls.map(([config]) => config.url)).toEqual(['/notes/10', '/notes/11']);
  expect((await flushOfflineQueue()).synced).toBe(2);
});

test('an account switch during replay stops further sends', async () => {
  const add = { method: 'post', url: '/diaper', data: { childId: 1, type: 'WET' } };
  await enqueueOfflineMutation(add);
  await enqueueOfflineMutation(add);
  api.request.mockImplementationOnce(async () => getAuth.mockReturnValue({ user: { id: 12 } }));
  expect((await flushOfflineQueue()).synced).toBe(1);
  expect(await getOfflineQueueCount()).toBe(0);
  await expect(enqueueOfflineMutation(add, 11)).rejects.toThrow('Account changed');
  getAuth.mockReturnValue({ user: { id: 11 } });
  expect(await getOfflineQueueCount()).toBe(1);
});

test('a reminder replay signals the app to refresh local alarms', async () => {
  await enqueueOfflineMutation({ method: 'delete', url: '/reminders/7' });
  api.request.mockRejectedValueOnce({ status: 404 });
  expect(await flushOfflineQueue()).toMatchObject({ synced: 1, failed: 0, remindersChanged: true });
});

test('offline reminder IDs survive retries and the last edit wins per account', async () => {
  await enqueueOfflineMutation({ method: 'post', url: '/reminders', data: { title: 'Local' } });
  await enqueueOfflineMutation({ method: 'put', url: '/reminders/1', data: { title: 'Changed' } });
  await enqueueOfflineMutation({ method: 'delete', url: '/reminders/1' });
  const changes = await pendingReminderChanges();
  const id = [...changes.keys()][0];
  expect(id).toMatch(/^pending-reminder-/);
  expect(changes.get('1')).toEqual({ id: '1', isDone: true });
  api.request.mockRejectedValueOnce(new Error('offline'));
  await flushOfflineQueue();
  expect((await pendingReminderChanges()).get(id).title).toBe('Local');
  getAuth.mockReturnValue({ user: { id: 12 } });
  expect((await pendingReminderChanges()).size).toBe(0);
  getAuth.mockReturnValue({ user: { id: 11 } });
  await flushOfflineQueue();
  expect((await pendingReminderChanges()).size).toBe(0);
});
