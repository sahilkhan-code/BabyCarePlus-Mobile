import React from 'react';
import { act, create } from 'react-test-renderer';
import useTodayDoses from '../src/hooks/useTodayDoses';
import medicineApi from '../src/api/medicineApi';
import eventBus from '../src/utils/eventBus';
import { buildDoseQueue } from '../src/utils/medicineTimeUtils';
import { syncMedicineDoseNotifications } from '../src/services/medicineNotificationService';

jest.mock('../src/api/medicineApi', () => ({ getToday: jest.fn() }));
jest.mock('../src/services/medicineNotificationService', () => ({ syncMedicineDoseNotifications: jest.fn() }));

let current, root;
const result = id => ({ success: true, data: { data: {
  medicines: [{ id }], upcoming: [{ id }], notificationDoses: [{ id: id + 1 }],
} } });
function Probe({ childId }) {
  current = useTodayDoses(childId);
  return null;
}

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  root = null;
  jest.useRealTimers();
  jest.clearAllMocks();
});

test('refresh at local midnight and sync account alarms separately', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 23, 59, 59) });
  medicineApi.getToday.mockResolvedValueOnce(result(1)).mockResolvedValueOnce(result(2));
  await act(async () => { root = create(<Probe childId={10} />); });
  expect(current.upcoming).toEqual([{ id: 1 }]);
  expect(syncMedicineDoseNotifications).toHaveBeenCalledWith();
  await act(async () => { jest.advanceTimersByTime(1000); });
  expect(current.upcoming).toEqual([{ id: 2 }]);
});

test('a slow request for the previous child cannot replace the current schedule', async () => {
  let finish;
  medicineApi.getToday.mockReturnValueOnce(new Promise(resolve => { finish = resolve; })).mockResolvedValueOnce(result(5));
  await act(async () => { root = create(<Probe childId={10} />); });
  await act(async () => { root.update(<Probe childId={11} />); });
  await act(async () => { finish(result(3)); });
  expect(current.medicines).toEqual([{ id: 5 }]);
  expect(syncMedicineDoseNotifications).toHaveBeenCalledTimes(1);
});

test('a selected dose never defaults to an earlier missed dose or a replacement', () => {
  const earlier = { id: 1, scheduledAt: '2026-12-26T02:30Z', status: 'MISSED' };
  const later = { id: 2, scheduledAt: '2026-12-26T06:30Z', status: 'UPCOMING' };
  const medicines = [{ id: 7, doses: [earlier, later] }];
  expect(buildDoseQueue(medicines, 2)[0].targetDose).toBe(later);
  expect(buildDoseQueue(medicines, 3)).toEqual([]);
  expect(buildDoseQueue(medicines, null)[0].targetDose).toBe(earlier);
  later.status = 'TAKEN';
  expect(buildDoseQueue(medicines, 2)[0].targetDose.status).toBe('TAKEN');
});

test('a shared dose change refreshes only the relevant child', async () => {
  medicineApi.getToday.mockResolvedValueOnce(result(1)).mockResolvedValueOnce(result(2));
  await act(async () => { root = create(<Probe childId={10} />); });
  await act(async () => eventBus.emit('CHILD_SYNC', { childId: 11, entity: 'dose' }));
  expect(current.upcoming).toEqual([{ id: 1 }]);
  await act(async () => eventBus.emit('CHILD_SYNC', { childId: 10, entity: 'dose' }));
  expect(current.upcoming).toEqual([{ id: 2 }]);
});
