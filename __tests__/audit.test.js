import AsyncStorage from '@react-native-async-storage/async-storage';
import { calculateAgeInMonths } from '../src/utils/calculateAgeInMonths';
import { getWeightStatus } from '../src/utils/whoGrowthStatus';
import { getGrowthInsight } from '../src/utils/growthInsights';
import { saveAuth } from '../src/utils/storage';
import apiClient from '../src/api/apiClients';
import {
  canQueueRequest,
  enqueueOfflineMutation,
  flushOfflineQueue,
  getOfflineQueueCount,
} from '../src/services/offlineQueueService';

jest.mock('../src/api/apiClients', () => ({ request: jest.fn() }));

test('historical comparisons use the age on the measurement date', () => {
  expect(calculateAgeInMonths('2025-01-15', '2025-08-14')).toBe(6);
  const status = getWeightStatus({ ageInMonths: 6, gender: 'Other', value: 7 });
  expect(getGrowthInsight('Weight', status).label).toBe('Unavailable');
});

test.each([
  ['post', '/auth/login'],
  ['post', '/auth/reset-password'],
  ['delete', '/user/delete-account'],
  ['post', '/auth/google'],
  ['patch', '/user/preferences'],
])('%s %s always requires a connection', (method, url) => {
  expect(canQueueRequest(method, url, {})).toBe(false);
});

test('concurrent writes survive an account switch and flush in order', async () => {
  await AsyncStorage.clear();
  await saveAuth({ id: 1 }, 'access', 'refresh');
  await Promise.all(['one', 'two'].map(title =>
    enqueueOfflineMutation({ method: 'post', url: '/notes', data: { title } })
  ));
  expect(await getOfflineQueueCount()).toBe(2);
  await saveAuth({ id: 2 }, 'other', 'other-refresh');
  expect((await flushOfflineQueue()).synced).toBe(0);
  await saveAuth({ id: 1 }, 'new', 'new-refresh');
  apiClient.request.mockRejectedValueOnce(new Error('offline'));
  expect((await flushOfflineQueue()).failed).toBe(2);
  expect((await flushOfflineQueue()).synced).toBe(2);
  expect(apiClient.request.mock.calls.map(([req]) => req.data.title)).toEqual(['one', 'one', 'two']);
});
