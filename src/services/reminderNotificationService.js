import { localAlertsEnabled } from './localAlerts';
import notifee, { TriggerType, AndroidImportance } from '@notifee/react-native';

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

export async function scheduleReminderNotification(reminder) {
  if (!localAlertsEnabled() || !reminder?.id || !reminder?.remindAt) return;

  await ensureReminderChannel();
  const timestamp = new Date(reminder.remindAt).getTime();
  if (!Number.isFinite(timestamp) || timestamp <= Date.now() || reminder.isDone) return;
  if (!localAlertsEnabled()) return;
  await notifee.createTriggerNotification(
    {
      id: String(reminder.id),
      data: { type: 'reminder_custom', reminderId: String(reminder.id) },
      title: reminder.title || 'Reminder',
      body: reminder.description || 'Reminder',
      android: {
        channelId: 'reminders',
        pressAction: { id: 'default' },
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp,
    }
  );
}

export async function cancelReminderNotification(id) {
  if (id == null) return;
  await notifee.cancelNotification(String(id));
}

export async function syncReminderNotifications(list = []) {
  if (!localAlertsEnabled()) return;
  await ensureReminderChannel();
  const ids = new Set(list.map(item => String(item.id)));
  for (const { notification } of await notifee.getTriggerNotifications()) {
    if (notification.android?.channelId === 'reminders' && /^\d+$/.test(notification.id) && !ids.has(notification.id)) {
      await cancelReminderNotification(notification.id);
    }
  }
  for (const reminder of list) {
    const remindAtMs = new Date(reminder?.remindAt).getTime();
    const isFuture = Number.isFinite(remindAtMs) && remindAtMs > Date.now();

    if (reminder?.isDone || !isFuture) {
      await cancelReminderNotification(reminder?.id);
      continue;
    }

    await scheduleReminderNotification(reminder);
  }
}
