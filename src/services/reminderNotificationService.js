import notifee, { TriggerType, AndroidImportance } from '@notifee/react-native';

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
  if (!reminder?.id || !reminder?.remindAt) return;

  await ensureReminderChannel();
  await notifee.createTriggerNotification(
    {
      id: String(reminder.id),
      title: reminder.title || 'Reminder',
      body: reminder.description || 'Reminder',
      android: {
        channelId: 'reminders',
        pressAction: { id: 'default' },
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp: new Date(reminder.remindAt).getTime(),
    }
  );
}

export async function cancelReminderNotification(id) {
  if (id == null) return;
  await notifee.cancelNotification(String(id));
}

export async function syncReminderNotifications(list = []) {
  await ensureReminderChannel();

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
