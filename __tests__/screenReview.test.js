import { deleteRecords } from '../src/utils/deleteRecords';
import { finishTimer } from '../src/services/finishTimer';
import calculateAgeText from '../src/utils/calculateAge';
import { parseDateOfBirth } from '../src/utils/parseDateOfBirth';
import { timeAgo } from '../src/components/Common/timeAgo';
import { showAlert } from '../src/context/AlertContext';

jest.mock('../src/context/AlertContext', () => ({ showAlert: jest.fn() }));

afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

test('bulk deletes retain failed rows and accept queued deletes', async () => {
  const remove = jest.fn()
    .mockResolvedValueOnce({ success: true })
    .mockResolvedValueOnce({ success: false })
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ queued: true });
  expect(await deleteRecords([1, 2, 3, 4], remove)).toEqual({ removed: [1, 4], failed: [2, 3] });
});

const native = () => ({
  getCurrentTimer: jest.fn().mockResolvedValue({ running: true, sessionId: 8, seconds: 125 }),
  stop: jest.fn(),
});

test('the floating control saves elapsed seconds before stopping the correct session', async () => {
  const timer = native();
  const api = { stop: jest.fn(async () => {
    expect(timer.stop).not.toHaveBeenCalled();
    return { success: true };
  }) };
  expect(await finishTimer(timer, api, 8, 11)).toBe(true);
  expect(api.stop).toHaveBeenCalledWith({ sessionId: 8, childId: 11, durationSec: 125 });
  expect(timer.stop).toHaveBeenCalledTimes(1);
});

test('a failed discard or changed timer leaves the device timer running', async () => {
  const timer = native();
  const api = { discard: jest.fn().mockResolvedValue({ success: false }) };
  expect(await finishTimer(timer, api, 8, 11, true)).toBe(false);
  expect(api.discard).toHaveBeenCalledWith(8, 11);
  expect(await finishTimer(timer, api, 7, 11, true)).toBe(false);
  expect(api.discard).toHaveBeenCalledTimes(1);
  expect(timer.stop).not.toHaveBeenCalled();
  expect(showAlert).toHaveBeenCalledTimes(2);
});

test('a newer timer is not stopped after a slow response', async () => {
  const timer = native();
  const api = { stop: async () => {
    timer.getCurrentTimer.mockResolvedValue({ running: true, sessionId: 9 });
    return { success: true };
  } };
  expect(await finishTimer(timer, api, 8, 11)).toBe(false);
  expect(timer.stop).not.toHaveBeenCalled();
});

test('birth dates stay on their calendar day and month-end never shows negative days', () => {
  jest.useFakeTimers({ now: new Date(2026, 2, 1, 12) });
  expect(parseDateOfBirth('2026-02-30')).toBeNull();
  expect(parseDateOfBirth('2026-01-31T00:00:00.000Z').getDate()).toBe(31);
  expect(calculateAgeText('2026-01-31T00:00:00.000Z')).toBe('1m 1d');
  expect(timeAgo(new Date(2026, 1, 28, 18))).toBe('Yesterday');
});
