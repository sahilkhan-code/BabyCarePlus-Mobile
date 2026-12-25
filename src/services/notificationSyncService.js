import API from '../api';
import { getDeviceTimezone } from '../utils/medicineTimeUtils';
import { showAlert } from '../context/AlertContext';
import { getAuth } from '../utils/storage';
import { alertRevision, localAlertsEnabled, setLocalAlerts } from './localAlerts';
import { syncMedicineDoseNotifications } from './medicineNotificationService';
import { syncReminderNotifications } from './reminderNotificationService';

let syncPromise = null;
let lastSyncAt = 0;

const MIN_SYNC_INTERVAL_MS = 8000;

const normalizeReminderRows = (res) => {
  if (!res?.success) return null;
  if (Array.isArray(res.data)) return res.data;
  return Array.isArray(res?.data?.data) ? res.data.data : null;
};

export async function syncNotificationState({ force = false } = {}) {
  const userId = getAuth()?.user.id;
  if (!userId) return false;
  while (syncPromise) {
    if (!force) return syncPromise;
    await syncPromise.catch(() => {});
    if (getAuth()?.user.id !== userId) return false;
  }
  const now = Date.now();

  if (!force && now - lastSyncAt < MIN_SYNC_INTERVAL_MS) {
    return false;
  }

  syncPromise = (async () => {
    const revision = alertRevision();
    const prefs = await API.user.getPreferences();
    if (getAuth()?.user.id !== userId) return false;
    const timeZone = getDeviceTimezone();
    if (prefs.success && timeZone && timeZone !== prefs.data.timeZone) {
      const updated = await API.user.updatePreferences({ timeZone, followLocalTime: true });
      if (getAuth()?.user.id !== userId) return false;
      if (!updated.success || updated.data?.data?.reviewCount) {
        showAlert({
          title: 'Review medicine times',
          message: 'Some schedules could not be adjusted to local time. Check upcoming doses in the medicine timeline.',
        });
      }
    }
    if (prefs.success && revision === alertRevision()) await setLocalAlerts(prefs.data.notificationsEnabled);
    if (!localAlertsEnabled()) return false;
    // A slow or failed reminder request must not prevent scheduling medicines.
    const reminders = async () => {
      const rows = normalizeReminderRows(await API.reminders.get());
      if (getAuth()?.user.id === userId && localAlertsEnabled() && rows) {
        await syncReminderNotifications(rows);
      }
    };
    const results = await Promise.allSettled([syncMedicineDoseNotifications(), reminders()]);
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;

    lastSyncAt = Date.now();
    return true;
  })().finally(() => {
    syncPromise = null;
  });

  return syncPromise;
}
