import { localAlertsEnabled } from './localAlerts';
import { pendingReminderChanges } from './offlineQueueService';
import { cancelTimedAlert, prepareTimedAlerts } from './timedAlerts';
import notifee, { AndroidImportance } from '@notifee/react-native';

export function futureReminderTime(value) {
  const selected = new Date(value);
  if (!Number.isFinite(selected.getTime()) || selected.getTime() <= Date.now()) return null;
  // Reject wall times normalized across a daylight-saving gap.
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:00$/.test(value)) {
    const [year, month, day, hours, minutes] = value.split(/[-T:]/).map(Number);
    if (selected.getFullYear() !== year || selected.getMonth() + 1 !== month ||
        selected.getDate() !== day || selected.getHours() !== hours || selected.getMinutes() !== minutes) return null;
  }
  return selected.toISOString();
}

export async function requestReminderPermission() {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= 1;
}

export async function ensureReminderChannel() {
  await notifee.createChannel({
    id: 'reminders',
    name: 'Reminders',
    sound: 'default',
    importance: AndroidImportance.HIGH,
  });
}

export async function scheduleReminderNotification(reminder, schedule) {
  if (!localAlertsEnabled() || !reminder?.id || !reminder?.remindAt) return;

  await ensureReminderChannel();
  const timestamp = new Date(reminder.remindAt).getTime();
  if (!Number.isFinite(timestamp) || timestamp <= Date.now() || reminder.isDone) return;
  if (!localAlertsEnabled()) return;
  const create = schedule || await prepareTimedAlerts();
  await create(
    {
      id: String(reminder.id),
      data: {
        type: 'reminder_custom',
        reminderId: String(reminder.id),
        scheduledAt: new Date(timestamp).toISOString(),
      },
      title: reminder.title || 'Reminder',
      body: reminder.description || 'Reminder',
      android: {
        onlyAlertOnce: true,
        channelId: 'reminders',
        pressAction: { id: 'default' },
      },
    },
    timestamp
  );
}

export async function cancelReminderNotification(id) {
  if (id == null) return;
  await cancelTimedAlert(String(id));
}

export async function syncReminderNotifications(list) {
  if (!localAlertsEnabled()) return;
  await ensureReminderChannel();
  const rows = new Map((list || []).map(item => [String(item.id), item]));
  for (const [id, change] of await pendingReminderChanges()) {
    rows.set(id, { ...rows.get(id), ...change });
  }
  const pending = await notifee.getTriggerNotifications();
  const schedule = await prepareTimedAlerts(pending);
  const pendingTimes = new Map(pending.map(item => [item.notification.id, item.trigger?.timestamp]));
  for (const { notification } of pending) {
    // Only a full server snapshot can establish that an existing reminder was removed.
    if (list && notification.android?.channelId === 'reminders' &&
        (/^\d+$/.test(notification.id) || notification.id.startsWith('pending-reminder-')) && !rows.has(notification.id)) {
      await cancelReminderNotification(notification.id);
    }
  }
  for (const reminder of rows.values()) {
    const remindAtMs = new Date(reminder?.remindAt).getTime();
    const isFuture = Number.isFinite(remindAtMs) && remindAtMs > Date.now();

    if (reminder?.isDone || !isFuture) {
      if (reminder?.isDone) await cancelReminderNotification(reminder.id);
      else if (reminder?.id != null && pendingTimes.get(String(reminder.id)) !== remindAtMs) {
        await cancelTimedAlert(String(reminder.id), true);
      }
      continue;
    }

    await scheduleReminderNotification(reminder, schedule);
  }
}
