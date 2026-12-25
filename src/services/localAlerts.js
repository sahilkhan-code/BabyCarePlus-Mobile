import { NativeModules } from 'react-native';
import notifee from '@notifee/react-native';
import { getAuth } from '../utils/storage';

let enabledFor = null;
let revision = 0;
export const alertRevision = () => revision;

export function localAlertsEnabled() {
  return enabledFor != null && enabledFor === getAuth()?.user.id;
}

export async function setLocalAlerts(enabled) {
  revision += 1;
  enabledFor = enabled ? getAuth()?.user.id : null;
  if (!enabledFor) {
    await Promise.all([notifee.cancelTriggerNotifications(), NativeModules?.LockedAlarms?.clear()]);
  }
}
