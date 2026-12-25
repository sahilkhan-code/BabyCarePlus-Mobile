import API from '../api';
import { getAuth } from '../utils/storage';
import { alertRevision, localAlertsEnabled, setLocalAlerts } from './localAlerts';
import { syncMedicineDoseNotifications } from './medicineNotificationService';
import {
  ensureReminderChannel,
  syncReminderNotifications,
} from './reminderNotificationService';

let syncPromise = null;
let lastSyncAt = 0;

const MIN_SYNC_INTERVAL_MS = 8000;

const normalizeReminderRows = (res) => {
  if (!res?.success) return null;
  if (Array.isArray(res.data)) return res.data;
  return Array.isArray(res?.data?.data) ? res.data.data : [];
};

const normalizeTodayPayload = (res) => {
  if (!res?.success) return null;
  return res?.data?.data || {};
};

export async function syncNotificationState({ activeChildId = null, force = false } = {}) {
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
    if (prefs.success && revision === alertRevision()) await setLocalAlerts(prefs.data.notificationsEnabled);
    if (!localAlertsEnabled()) return false;
    await ensureReminderChannel();

    const reminderRes = await API.reminders.get();
    const reminderRows = normalizeReminderRows(reminderRes);
    if (getAuth()?.user.id !== userId || !localAlertsEnabled()) return false;
    if (reminderRows) {
      await syncReminderNotifications(reminderRows);
    }

    if (activeChildId) {
      const todayRes = await API.medicines.getToday(activeChildId);
      const todayData = normalizeTodayPayload(todayRes);
      if (todayData && getAuth()?.user.id === userId && localAlertsEnabled()) {
        await syncMedicineDoseNotifications({
          childId: activeChildId,
          upcoming: [...(todayData.upcoming || []), ...(todayData.notificationDoses || [])],
          missed: Array.isArray(todayData.missed) ? todayData.missed : [],
        });
      }
    }

    lastSyncAt = Date.now();
    return true;
  })().finally(() => {
    syncPromise = null;
  });

  return syncPromise;
}
