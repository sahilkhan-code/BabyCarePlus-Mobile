import medicineApi from '../src/api/medicineApi';
import { syncMedicineDoseNotifications } from '../src/services/medicineNotificationService';
jest.mock('../src/api/medicineApi', () => ({ getAlerts: jest.fn() }));
jest.mock('../src/utils/storage', () => ({ getAuth: () => ({ user: { id: 7 } }) }));
import { recordReminderEvent } from '../src/services/reminderDelivery';
import { NativeModules, Platform } from 'react-native';
import notifee, { AlarmType, TriggerType } from '@notifee/react-native';
import { handleFirebaseBackgroundMessage } from '../src/services/firebaseMessagingService';
import { handleIncomingRemotePayload } from '../src/services/pushNotificationService';
import { cancelTimedAlert, prepareTimedAlerts } from '../src/services/timedAlerts';
import { syncReminderNotifications } from '../src/services/reminderNotificationService';
import { pendingReminderChanges } from '../src/services/offlineQueueService';
import { localAlertsEnabled } from '../src/services/localAlerts';

jest.mock('../src/api', () => ({}));
jest.mock('../src/services/pushNotificationService', () => ({ handleIncomingRemotePayload: jest.fn(), ensurePushChannels: jest.fn(), requestPushPermission: async () => true }));
jest.mock('../src/services/offlineQueueService', () => ({ pendingReminderChanges: jest.fn() }));
jest.mock('../src/services/localAlerts', () => ({ localAlertsEnabled: jest.fn() }));

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 36 },
  NativeModules: { LockedAlarms: { update: jest.fn() } },
}));
const notification = { id: 'med-dose-test', android: { channelId: 'general' } };
const future = Date.now() + 600000;
const exact = { type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE };
const access = alarm => ({ authorizationStatus: 1, android: { alarm } });

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'android';
  localAlertsEnabled.mockReturnValue(true);
  notifee.getNotificationSettings.mockResolvedValue(access(1));
});


test.each([[1, exact], [0, undefined]])('Android alarm access %i replaces the previous scheduler', async (allowed, alarmManager) => {
  notifee.getNotificationSettings.mockResolvedValue(access(allowed));
  const schedule = await prepareTimedAlerts([{ notification, trigger: allowed ? {} : { alarmManager: exact } }]);
  await schedule(notification, future);
  expect(notifee.cancelTriggerNotification).toHaveBeenCalledWith(notification.id);
  expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(1);
  expect(notifee.createTriggerNotification).toHaveBeenCalledWith(notification, {
    type: TriggerType.TIMESTAMP, timestamp: future, alarmManager,
  });
});

test('iOS stays on the platform timestamp trigger', async () => {
  Platform.OS = 'ios';
  const schedule = await prepareTimedAlerts();
  await schedule(notification, future);
  expect(notifee.getNotificationSettings).not.toHaveBeenCalled();
  expect(notifee.createTriggerNotification.mock.calls[0][1]).not.toHaveProperty('alarmManager');
});

test('denial during native scheduling retries once without exact access', async () => {
  const schedule = await prepareTimedAlerts();
  notifee.createTriggerNotification.mockRejectedValueOnce(new Error('permission'));
  notifee.getNotificationSettings.mockResolvedValue(access(0));
  await schedule(notification, future);
  expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(2);
  expect(notifee.createTriggerNotification.mock.calls[1][1]).not.toHaveProperty('alarmManager');
});

test('expired alerts and disabled accounts never schedule', async () => {
  const schedule = await prepareTimedAlerts();
  await schedule(notification, Date.now() - 1);
  localAlertsEnabled.mockReturnValue(false);
  await schedule(notification, future);
  expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
});

test('a local reminder transfers to its server ID without deleting unrelated timers', async () => {
  const id = 'pending-reminder-one';
  const reminder = { title: 'Test', remindAt: new Date(future).toISOString() };
  pendingReminderChanges.mockResolvedValue(new Map([[id, { id, ...reminder }]]));
  await syncReminderNotifications();
  const local = notifee.createTriggerNotification.mock.calls[0][0];
  expect(local.id).toBe(id);
  notifee.getTriggerNotifications.mockResolvedValueOnce([
    { notification: local },
    { notification: { id: 'diaper-x', android: { channelId: 'reminders' } } },
  ]);
  pendingReminderChanges.mockResolvedValue(new Map());
  await syncReminderNotifications([{ id: 8, ...reminder }]);
  expect(notifee.cancelNotification.mock.calls).toEqual([[id]]);
  expect(notifee.createTriggerNotification.mock.calls[1][0].id).toBe('8');
});

test('Android leaves background notifications to Firebase and displays data-only messages once', async () => {
  const data = { title: 'Alert', body: 'Test' };
  await handleFirebaseBackgroundMessage({ notification: { title: 'Alert' }, data });
  expect(handleIncomingRemotePayload).not.toHaveBeenCalled();
  await handleFirebaseBackgroundMessage({ data });
  expect(handleIncomingRemotePayload).toHaveBeenCalledTimes(1);
});

test('Android below 12 does not require special alarm access', async () => {
  Platform.Version = 30;
  try {
    notifee.getNotificationSettings.mockResolvedValue(access(0));
    const schedule = await prepareTimedAlerts();
    await schedule(notification, future);
    expect(notifee.createTriggerNotification.mock.calls[0][1].alarmManager).toEqual(exact);
  } finally {
    Platform.Version = 36;
  }
});

test('the locked boot bridge only receives scheduling fields and mirrors cancellations', async () => {
  const schedule = await prepareTimedAlerts();
  await schedule({ ...notification, title: 'Private', body: 'Not stored' }, future);
  await cancelTimedAlert(notification.id);
  expect(NativeModules.LockedAlarms.update.mock.calls).toEqual([
    [notification.id, 'general', future],
    [notification.id, '', 0],
  ]);
});

const custom = {
  type: 'reminder_custom', reminderId: '37', title: 'Check', body: 'Test',
  scheduledAt: '2026-12-25T20:04:41.000Z',
};

test('dismissed local delivery suppresses a server duplicate but allows a later occurrence', async () => {
  await recordReminderEvent({ type: 'DISMISSED', detail: { notification: { data: custom } } });
  await handleFirebaseBackgroundMessage({ data: custom });
  expect(notifee.displayNotification).not.toHaveBeenCalled();
  notifee.getTriggerNotifications.mockResolvedValueOnce([]);
  await handleFirebaseBackgroundMessage({ data: { ...custom, scheduledAt: '2026-12-26T20:04:41.000Z' } });
  expect(notifee.displayNotification).toHaveBeenCalledWith(expect.objectContaining({ id: '37' }));
});

test('fallback leaves a visible occurrence untouched', async () => {
  const data = { ...custom, reminderId: '38' };
  notifee.getDisplayedNotifications.mockResolvedValueOnce([{ notification: { data } }]);
  await handleFirebaseBackgroundMessage({ data });
  expect(notifee.displayNotification).not.toHaveBeenCalled();
});

test('fallback replaces a delayed alarm without cancelling a later edit', async () => {
  const data = { ...custom, reminderId: '39' };
  const pending = timestamp => [{ notification: { id: '39' }, trigger: { timestamp } }];
  notifee.getTriggerNotifications.mockResolvedValueOnce(pending(Date.parse(data.scheduledAt) + 1000));
  await handleFirebaseBackgroundMessage({ data });
  expect(notifee.displayNotification).not.toHaveBeenCalled();
  notifee.getTriggerNotifications.mockResolvedValueOnce(pending(Date.parse(data.scheduledAt)));
  await handleFirebaseBackgroundMessage({ data });
  expect(notifee.displayNotification).toHaveBeenCalledTimes(1);
  expect(notifee.cancelTriggerNotification).toHaveBeenCalledWith('39');
});

test('medicine pushes respect local delivery, dose time and separate missed status', async () => {
  const data = { type: 'reminder_medicine', doseId: 'qa', scheduledAt: new Date(Date.now() - 1000).toISOString() };
  await handleFirebaseBackgroundMessage({ data: { ...data, scheduledAt: new Date(future).toISOString() } });
  await recordReminderEvent({ type: 'DELIVERED', detail: { notification: { data } } });
  await handleFirebaseBackgroundMessage({ data });
  expect(notifee.displayNotification).not.toHaveBeenCalled();
  const missed = { ...data, type: 'reminder_medicine_missed' };
  notifee.getTriggerNotifications.mockResolvedValue([]);
  await handleFirebaseBackgroundMessage({ data: missed });
  await handleFirebaseBackgroundMessage({ data: missed });
  expect(notifee.displayNotification).toHaveBeenCalledTimes(1);
  expect(notifee.displayNotification).toHaveBeenCalledWith(expect.objectContaining({ id: 'med-missed-qa' }));
});


test('sync preserves a due alarm while Android is dispatching it, and removes a deleted dose', async () => {
  const timestamp = Date.now() - 500;
  const dose = { id: 'test', childId: 3, status: 'UPCOMING', scheduledAt: new Date(timestamp).toISOString(),
    medicine: { createdByUserId: 7 } };
  medicineApi.getAlerts.mockResolvedValue({ success: true, data: { data: [dose] } });
  notifee.getTriggerNotifications.mockResolvedValueOnce([
    { notification, trigger: { timestamp } },
    { notification: { id: 'med-dose-deleted' }, trigger: { timestamp } },
  ]);
  await syncMedicineDoseNotifications();
  expect(notifee.cancelTriggerNotification.mock.calls).toEqual([['med-dose-deleted']]);
  expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
});

test('a due reminder survives sync until delivery but completed and changed ones do not', async () => {
  const timestamp = Date.now() - 500;
  const remindAt = new Date(timestamp).toISOString();
  pendingReminderChanges.mockResolvedValue(new Map());
  notifee.getTriggerNotifications.mockResolvedValueOnce(['1', '2', '3'].map(id => ({
    notification: { id, android: { channelId: 'reminders' } },
    trigger: { timestamp: id === '3' ? future : timestamp },
  })));
  await syncReminderNotifications([{ id: 1, remindAt }, { id: 2, remindAt, isDone: true }, { id: 3, remindAt }]);
  expect(notifee.cancelTriggerNotification.mock.calls).toEqual([['3']]);
  expect(notifee.cancelNotification.mock.calls).toEqual([['2']]);
  expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
});
