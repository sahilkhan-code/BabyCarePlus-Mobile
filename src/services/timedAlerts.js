import { NativeModules, Platform } from 'react-native';
import notifee, { AlarmType, AndroidNotificationSetting, TriggerType } from '@notifee/react-native';
import { localAlertsEnabled } from './localAlerts';

export async function cancelTimedAlert(id, pendingOnly = false) {
  await Promise.all([
    pendingOnly ? notifee.cancelTriggerNotification(id) : notifee.cancelNotification(id),
    NativeModules?.LockedAlarms?.update(id, '', 0),
  ]);
}

export async function alarmAccess() {
  if (Platform.OS !== 'android') return { android: false };
  const settings = await notifee.getNotificationSettings();
  return {
    android: true,
    notifications: settings.authorizationStatus >= 1,
    exact: Platform.Version < 31 || settings.android?.alarm === AndroidNotificationSetting.ENABLED,
  };
}

export async function prepareTimedAlerts(pending) {
  const access = await alarmAccess().catch(() => ({ android: true, exact: false }));
  const previous = access.android ? pending || await notifee.getTriggerNotifications().catch(() => []) : [];
  return async (notification, timestamp) => {
    if (!localAlertsEnabled() || !Number.isFinite(timestamp) || timestamp <= Date.now()) return;
    const trigger = { type: TriggerType.TIMESTAMP, timestamp };
    if (access.exact) {
      trigger.alarmManager = { type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE };
    }
    const old = previous.find(item => item.notification.id === notification.id);
    // WorkManager and AlarmManager do not replace each other's pending jobs.
    if (old && Boolean(old.trigger?.alarmManager) !== access.exact) {
      await cancelTimedAlert(notification.id, true);
    }
    if (!localAlertsEnabled() || timestamp <= Date.now()) return;
    try {
      await notifee.createTriggerNotification(notification, trigger);
    } catch (error) {
      if (!access.exact || (await alarmAccess()).exact) throw error;
      // Access was revoked between the check and the native call.
      if (localAlertsEnabled() && timestamp > Date.now()) {
        await notifee.createTriggerNotification(notification, { type: TriggerType.TIMESTAMP, timestamp });
      }
    }
    if (access.android && localAlertsEnabled()) {
      await NativeModules?.LockedAlarms?.update(notification.id, notification.android.channelId, timestamp);
    }
    if (!localAlertsEnabled()) await cancelTimedAlert(notification.id, true);
  };
}
