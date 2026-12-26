import React, { useContext } from 'react';
import { act, create } from 'react-test-renderer';
import { NativeModules, AppState } from 'react-native';
import Storage from 'react-native-encrypted-storage';
import { AuthContext } from '../src/context/AuthContext';
import { FeedRunningContext, FeedRunningProvider } from '../src/context/FeedRunningContext';
import { SleepRunningContext, SleepRunningProvider } from '../src/context/SleepRunningContext';

jest.mock('../src/context/AuthContext', () => ({ AuthContext: require('react').createContext({}) }));
jest.mock('react-native-encrypted-storage', () => ({
  getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn().mockResolvedValue(null),
}));

const saved = { sessionId: 10, childId: 3, side: 'RIGHT', left: 20, right: 90, seconds: 110 };
const timer = { getCurrentTimer: jest.fn(), restore: jest.fn(), stop: jest.fn() };
let tree, state;
function Probe({ sleep }) {
  state = useContext(sleep ? SleepRunningContext : FeedRunningContext);
  return null;
}
async function mount(child = 3, sleep = false, role = 'OWNER') {
  const Provider = sleep ? SleepRunningProvider : FeedRunningProvider;
  const auth = { user: { id: 7 }, activeChild: { id: child, accessRole: role } };
  await act(async () => {
    tree = create(<AuthContext.Provider value={auth}>
      <Provider><Probe sleep={sleep} /></Provider>
    </AuthContext.Provider>);
  });
}
beforeEach(() => {
  jest.clearAllMocks();
  AppState.currentState = 'active';
  NativeModules.FeedingModule = timer;
  NativeModules.SleepModule = timer;
  timer.getCurrentTimer.mockResolvedValue({ running: false });
  Storage.getItem.mockResolvedValue(JSON.stringify(saved));
});
afterEach(async () => { await act(async () => tree.unmount()); });

test('reuses the session and split, then clears the backup on completion', async () => {
  await mount();
  expect(Storage.getItem).toHaveBeenCalledWith('timer-Feeding-7');
  expect(timer.restore).toHaveBeenCalledWith(10, 110, 'RIGHT', 20, 0);
  expect(state).toMatchObject({ paused: true, running: true, sessionId: 10, childId: 3 });
  expect(state.recovery.recovered).toBe(true);
  await act(async () => { state.setRunning(false); state.setSessionId(null); state.setChildId(null); });
  expect(Storage.removeItem).toHaveBeenCalledWith('timer-Feeding-7');
});
test('sleep recovers paused without adding wall time', async () => {
  await mount(3, true);
  expect(timer.restore).toHaveBeenCalledWith(10, 110);
  expect(state).toMatchObject({ paused: true, seconds: 110 });
  expect(state.pausedAtMs - state.startEpochMs).toBe(110000);
});
test('a different child cannot take over the session', async () => {
  await mount(4);
  expect(state.recovery.blocked).toBe(true);
  expect(timer.restore).not.toHaveBeenCalled();
});
test('viewer cannot restart the service', async () => {
  await mount(3, false, 'VIEWER');
  expect(timer.restore).not.toHaveBeenCalled();
});
test('inconsistent split is rejected', async () => {
  Storage.getItem.mockResolvedValue(JSON.stringify({ ...saved, right: 0 }));
  await mount();
  expect(timer.restore).not.toHaveBeenCalled();
  expect(state.recovery.failed).toBe(true);
});
test('existing live service takes precedence over stored elapsed time', async () => {
  timer.getCurrentTimer.mockResolvedValue({ ...saved, seconds: 120, right: 100, running: true, paused: false });
  await mount();
  expect(timer.restore).not.toHaveBeenCalled();
  expect(state.paused).toBe(false);
  expect(JSON.parse(Storage.setItem.mock.calls[0][1]).right).toBe(100);
});
