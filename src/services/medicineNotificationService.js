import { localAlertsEnabled } from './localAlerts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { TriggerType } from '@notifee/react-native';
import moment from 'moment';
import { ensurePushChannels, requestPushPermission } from './pushNotificationService';

const STORAGE_KEY = 'medicine_notification_ids_by_child_v1';
const MISSED_STORAGE_KEY = 'medicine_missed_alerted_ids_v1';

const buildNotificationId = (doseId) => `med-dose-${doseId}`;

const parseStoredMap = async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
};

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

const saveStoredMap = async (map) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (e) {
  }
};

export async function syncMedicineDoseNotifications({ childId, upcoming = [], missed = [] }) {
  if (!childId || !localAlertsEnabled()) return;

  const hasPermission = await requestPushPermission();
  if (!hasPermission) return;

  await ensurePushChannels();

  const nowMs = Date.now();
  const validUpcoming = Array.isArray(upcoming)
    ? upcoming.filter((dose) => {
      const ts = new Date(dose?.scheduledAt || '').getTime();
      return dose?.id && Number.isFinite(ts) && ts > nowMs;
    })
    : [];

  const desiredIds = new Set(validUpcoming.map((dose) => buildNotificationId(dose.id)));

  const storedMap = await parseStoredMap();
  const prevIds = Array.isArray(storedMap[childId]) ? storedMap[childId] : [];

  for (const id of prevIds) {
    if (!desiredIds.has(id)) {
      await notifee.cancelNotification(id);
    }
  }

  for (const dose of validUpcoming) {
    if (!localAlertsEnabled()) return;
    const fireAtMs = new Date(dose.scheduledAt).getTime();
    const notificationId = buildNotificationId(dose.id);
    const medName = dose?.medicine?.name || 'Medicine';
    const scheduleLabel = moment(dose.scheduledAt).format('h:mm A');

    await notifee.createTriggerNotification(
      {
        id: notificationId,
        title: `${medName} dose time`,
        body: `Due at ${scheduleLabel}. Tap to open and log this dose.`,
        data: {
          type: 'reminder_medicine',
          doseId: String(dose.id),
          childId: String(childId),
          medicineId: dose?.medicine?.id ? String(dose.medicine.id) : '',
        },
        android: {
          channelId: 'general',
          smallIcon: 'ic_launcher',
          pressAction: { id: 'default' },
        },
      },
      {
        type: TriggerType.TIMESTAMP,
        timestamp: fireAtMs,
      }
    );
  }

  storedMap[childId] = Array.from(desiredIds);
  await saveStoredMap(storedMap);

  const sentMissed = await parseStoredSet(MISSED_STORAGE_KEY);
  const recentMissed = Array.isArray(missed)
    ? missed.filter((dose) => {
      if (!dose?.id) return false;
      const ts = new Date(dose?.scheduledAt || '').getTime();
      if (!Number.isFinite(ts)) return false;
      return ts <= Date.now() && Date.now() - ts <= 2 * 60 * 60 * 1000; // alert recently missed doses only
    })
    : [];

  for (const dose of recentMissed) {
    if (!localAlertsEnabled()) return;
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
        childId: String(childId),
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
