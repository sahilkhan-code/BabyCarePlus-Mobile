import API from '../api';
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
  const now = Date.now();
  if (syncPromise) {
    return syncPromise;
  }

  if (!force && now - lastSyncAt < MIN_SYNC_INTERVAL_MS) {
    return false;
  }

  syncPromise = (async () => {
    await ensureReminderChannel();

    const reminderRes = await API.reminders.get();
    const reminderRows = normalizeReminderRows(reminderRes);
    if (reminderRows) {
      await syncReminderNotifications(reminderRows);
    }

    if (activeChildId) {
      const todayRes = await API.medicines.getToday(activeChildId);
      const todayData = normalizeTodayPayload(todayRes);
      if (todayData) {
        await syncMedicineDoseNotifications({
          childId: activeChildId,
          upcoming: Array.isArray(todayData.upcoming) ? todayData.upcoming : [],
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
