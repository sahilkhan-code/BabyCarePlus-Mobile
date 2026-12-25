import { localAlertsEnabled } from './localAlerts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee from '@notifee/react-native';
import { cancelTimedAlert, prepareTimedAlerts } from './timedAlerts';
import moment from 'moment';
import { ensurePushChannels, requestPushPermission } from './pushNotificationService';
import medicineApi from '../api/medicineApi';
import { getAuth } from '../utils/storage';

const MISSED_STORAGE_KEY = 'medicine_missed_alerted_ids_v1';

const buildNotificationId = (doseId) => `med-dose-${doseId}`;

export async function cancelDoseAlerts(doseId) {
  await Promise.all([
    cancelTimedAlert(buildNotificationId(doseId)),
    notifee.cancelNotification('med-missed-' + doseId),
  ]);
}

const parseStoredSet = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr);
  } catch (e) {
    return new Set();
  }
};

const saveStoredSet = async (key, set) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch (e) {
  }
};

let lastSync = Promise.resolve();

export function syncMedicineDoseNotifications() {
  const userId = getAuth()?.user.id;
  if (!userId || !localAlertsEnabled()) return Promise.resolve();
  const stillActive = () => userId === getAuth()?.user.id && localAlertsEnabled();
  const sync = lastSync.then(async () => {
    if (!stillActive()) return;
    const response = await medicineApi.getAlerts();
    const rows = response?.data?.data;
    if (!stillActive() || !response?.success || !Array.isArray(rows)) return;
    const own = rows.filter(row => row?.medicine?.createdByUserId === userId && row.childId && row.id);
    await applyMedicineAlerts(own, stillActive);
  });
  lastSync = sync.catch(() => {});
  return sync;
}

async function applyMedicineAlerts(rows, stillActive) {
  const nowMs = Date.now();
  const validUpcoming = rows.filter(dose =>
    dose.status === 'UPCOMING' && Date.parse(dose.scheduledAt) > nowMs
  );
  const desiredIds = new Set(validUpcoming.map(dose => buildNotificationId(dose.id)));
  const pending = await notifee.getTriggerNotifications();
  for (const { notification } of pending) {
    if (!stillActive()) return;
    if (notification.id?.startsWith('med-dose-') && !desiredIds.has(notification.id)) {
      await cancelTimedAlert(notification.id, true);
    }
  }

  if (!rows.length || !stillActive() || !(await requestPushPermission())) return;
  await ensurePushChannels();
  const schedule = await prepareTimedAlerts(pending);
  for (const dose of validUpcoming) {
    if (!stillActive()) return;
    const fireAtMs = new Date(dose.scheduledAt).getTime();
    const notificationId = buildNotificationId(dose.id);
    const medName = dose?.medicine?.name || 'Medicine';
    const scheduleLabel = moment(dose.scheduledAt).format('h:mm A');

    await schedule(
      {
        id: notificationId,
        title: `${medName} dose time`,
        body: `Due at ${scheduleLabel}. Tap to open and log this dose.`,
        data: {
          type: 'reminder_medicine',
          doseId: String(dose.id),
          childId: String(dose.childId),
          medicineId: dose?.medicine?.id ? String(dose.medicine.id) : '',
        },
        android: {
          onlyAlertOnce: true,
          channelId: 'general',
          smallIcon: 'ic_launcher',
          pressAction: { id: 'default' },
        },
      },
      fireAtMs
    );
  }

  const sentMissed = await parseStoredSet(MISSED_STORAGE_KEY);
  const recentMissed = rows.filter(dose => {
    const age = Date.now() - Date.parse(dose.scheduledAt);
    return dose.status === 'MISSED' && age >= 0 && age <= 2 * 60 * 60 * 1000;
  });

  for (const dose of recentMissed) {
    if (!stillActive()) return;
    const id = `med-missed-${dose.id}`;
    if (sentMissed.has(id)) continue;
    const medName = dose?.medicine?.name || 'Medicine';
    await notifee.displayNotification({
      id,
      title: `${medName} dose missed`,
      body: 'Dose is overdue. Open app to log now.',
      data: {
        type: 'reminder_medicine_missed',
        doseId: String(dose.id),
        childId: String(dose.childId),
        medicineId: dose?.medicine?.id ? String(dose.medicine.id) : '',
      },
      android: {
        channelId: 'general',
        smallIcon: 'ic_launcher',
        pressAction: { id: 'default' },
      },
    });
    sentMissed.add(id);
  }
  await saveStoredSet(MISSED_STORAGE_KEY, sentMissed);
}
