import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { EventType } from '@notifee/react-native';
import { ensureReminderChannel } from './reminderNotificationService';
import { ensurePushChannels } from './pushNotificationService';
import { cancelTimedAlert } from './timedAlerts';

const key = 'recentReminderDeliveries.v1';
let writes = Promise.resolve();

function medicineId(data) {
  if (!data?.doseId) return null;
  if (data.type === 'reminder_medicine') return 'med-dose-' + data.doseId;
  if (data.type === 'reminder_medicine_missed') return 'med-missed-' + data.doseId;
  return null;
}

function occurrence(data) {
  const medicine = medicineId(data);
  if (medicine && Number.isFinite(Date.parse(data.scheduledAt))) {
    return medicine + ':' + Date.parse(data.scheduledAt);
  }
  if (data?.type !== 'reminder_custom' || !/^\d+$/.test(data.reminderId)) return null;
  const time = Date.parse(data.scheduledAt);
  return Number.isFinite(time) ? data.reminderId + ':' + time : null;
}

async function recent() {
  try {
    const rows = JSON.parse(await AsyncStorage.getItem(key));
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

// Record actual delivery, never just the creation of an alarm.
export async function recordReminderEvent({ type, detail }) {
  if (Platform.OS !== 'android' || ![EventType.DELIVERED, EventType.DISMISSED, EventType.PRESS].includes(type)) return;
  const id = occurrence(detail?.notification?.data);
  if (!id) return;
  writes = writes.then(async () => {
    const rows = await recent();
    if (!rows.includes(id)) await AsyncStorage.setItem(key, JSON.stringify([...rows.slice(-127), id]));
  }).catch(() => {});
  await writes;
}

export async function alreadyDelivered(data) {
  await writes;
  return (await recent()).includes(occurrence(data));
}

export async function handleReminderFallback({ title, body, data }) {
  const id = occurrence(data);
  if (!id || Platform.OS !== 'android') return false;
  const medicine = medicineId(data);
  const notificationId = medicine || data.reminderId;
  if (medicine && Date.parse(data.scheduledAt) > Date.now()) return true;
  if (await alreadyDelivered(data)) return true;
  const visible = await notifee.getDisplayedNotifications().catch(() => []);
  if (visible.some(item => occurrence(item.notification?.data) === id)) return true;
  const pending = await notifee.getTriggerNotifications().catch(() => []);
  const alarm = pending.find(item => item.notification.id === notificationId);
  const alarmTime = alarm?.trigger?.timestamp;
  if (alarmTime && alarmTime !== Date.parse(data.scheduledAt)) return true; // rescheduled
  if (medicine) await ensurePushChannels();
  else await ensureReminderChannel();
  await notifee.displayNotification({
    id: notificationId, title, body, data,
    android: { channelId: medicine ? 'general' : 'reminders', onlyAlertOnce: true, pressAction: { id: 'default' } },
  });
  await recordReminderEvent({ type: EventType.DELIVERED, detail: { notification: { data } } });
  if (alarm) await cancelTimedAlert(notificationId, true);
  return true;
}
