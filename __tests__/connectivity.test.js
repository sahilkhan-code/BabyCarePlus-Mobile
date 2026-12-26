import React from 'react';
import { act, create } from 'react-test-renderer';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ConnectivityProvider } from '../src/context/ConnectivityContext';
import api from '../src/api/apiClients';
import { enqueueOfflineMutation, getOfflineQueueCount } from '../src/services/offlineQueueService';

jest.mock('../src/context/AuthContext', () => ({
  AuthContext: require('react').createContext({ user: { id: 11 } }),
}));
jest.mock('../src/api/apiClients', () => ({ request: jest.fn() }));
jest.mock('../src/utils/storage', () => ({ getAuth: () => ({ user: { id: 11 } }) }));

let provider;
let connection;
const advance = ms => act(async () => { jest.advanceTimersByTime(ms); });
beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  api.request.mockReset();
  NetInfo.addEventListener.mockImplementationOnce(listener => {
    connection = isConnected => act(async () => listener({ isConnected }));
    return jest.fn();
  });
  await enqueueOfflineMutation({ method: 'post', url: '/diaper', data: { childId: 7, type: 'WET' } });
  await act(async () => { provider = create(<ConnectivityProvider />); });
});
afterEach(async () => {
  await act(async () => provider.unmount());
  jest.useRealTimers();
});

test('the first request after reconnect can fail before the network is usable', async () => {
  api.request.mockRejectedValueOnce({ status: null }).mockResolvedValue({});
  await connection(true);
  expect(await getOfflineQueueCount()).toBe(1);
  await advance(3000);
  expect(await getOfflineQueueCount()).toBe(0);
  const keys = api.request.mock.calls.map(([config]) => config.headers['Idempotency-Key']);
  expect(keys).toEqual([expect.any(String), keys[0]]);
});

test('server outages have a bounded retry budget', async () => {
  api.request.mockRejectedValue({ status: 503 });
  await connection(true);
  for (const ms of [3000, 10000, 30000, 60000]) await advance(ms);
  expect(api.request).toHaveBeenCalledTimes(4);
  expect(await getOfflineQueueCount()).toBe(1);
});

test('disconnect cancels the timer and a denied request stays pending without retry', async () => {
  api.request.mockRejectedValueOnce({ status: null }).mockRejectedValue({ status: 403 });
  await connection(true);
  await connection(false);
  await advance(30000);
  expect(api.request).toHaveBeenCalledTimes(1);
  await connection(true);
  await advance(30000);
  expect(api.request).toHaveBeenCalledTimes(2);
  expect(await getOfflineQueueCount()).toBe(1);
});
