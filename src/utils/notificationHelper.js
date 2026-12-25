import { cancelTimedAlert, prepareTimedAlerts } from '../services/timedAlerts';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { localAlertsEnabled } from '../services/localAlerts';
import { showAlert } from '../context/AlertContext';

export async function requestNotificationPermission() {
    const settings = await notifee.requestPermission();
    if (settings.authorizationStatus < 1) {
        showAlert({
            title: 'Permission required',
            message: 'Please enable notifications to receive reminders.'
        });
        return false;
    }
    return true;
}

export async function ensureChannel() {
    await notifee.createChannel({
        id: 'reminders',
        name: 'Reminders',
        sound: 'default',
        importance: AndroidImportance.HIGH,
    });
}

/**
 * Schedules a local notification.
 * @param {Object} options 
 * @param {string} options.id 
 * @param {string} options.title 
 * @param {string} options.body 
 * @param {number} options.delayMin - Delay in minutes from now
 */
export async function scheduleNotification({ id, title, body, delayMin }) {
    if (!localAlertsEnabled()) {
        showAlert({ title: 'Reminder unavailable', message: 'Check notification settings to enable local alerts.' });
        return;
    }
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) return;

    await ensureChannel();

    const timestamp = Date.now() + delayMin * 60 * 1000;

    if (!localAlertsEnabled()) return;
    const schedule = await prepareTimedAlerts();
    await schedule(
        {
            id: id || Date.now().toString(),
            title: title || 'Baby Care Plus',
            body: body || 'Reminder',
            android: {
                onlyAlertOnce: true,
                channelId: 'reminders',
                pressAction: { id: 'default' },
                importance: AndroidImportance.HIGH,
            },
            ios: {
                critical: true,
            }
        },
        timestamp
    );
}

export async function cancelNotification(id) {
    if (id) {
        await cancelTimedAlert(id.toString());
    }
}
