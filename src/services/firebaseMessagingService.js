import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import EncryptedStorage from 'react-native-encrypted-storage';
import { getAuth } from '../utils/storage';
import API from '../api';
import { handleReminderFallback } from './reminderDelivery';
import {
  handleIncomingRemotePayload,
  requestPushPermission,
  showCustomPushNotification,
} from './pushNotificationService';

const toCustomPayload = (remoteMessage) => {
  const notification = remoteMessage?.notification || {};
  const data = remoteMessage?.data || {};

  return {
    title: notification.title || data.title || 'BabyCarePlus',
    body: notification.body || data.body || '',
    data,
    picture: data.picture,
    color: data.color,
  };
};

export async function syncFcmTokenToBackend() {
  try {
    const current = getAuth();
    if (!current) return null;
    const token = await messaging().getToken();
    if (!token || current !== getAuth()) return null;
    const result = await API.notifications.registerToken({ token, platform: Platform.OS });
    if (result.success && current.user.id === getAuth()?.user.id) {
      await EncryptedStorage.setItem('PUSH_TOKEN', token);
    }
    return token;
  } catch (e) {
    return null;
  }
}

export async function initFirebaseMessaging(onNotificationPress) {
  try {
    await requestPushPermission();

    await syncFcmTokenToBackend();

    const unsubOnMessage = messaging().onMessage(async (remoteMessage) => {
      const payload = toCustomPayload(remoteMessage);
      if (!await handleReminderFallback(payload)) await showCustomPushNotification(payload);
    });

    const unsubOnOpen = messaging().onNotificationOpenedApp((remoteMessage) => {
      if (onNotificationPress) {
        onNotificationPress(remoteMessage);
      }
    });

    const initialNotification = await messaging().getInitialNotification();
    if (initialNotification && onNotificationPress) {
      onNotificationPress(initialNotification);
    }

    const unsubTokenRefresh = messaging().onTokenRefresh(async () => {
      await syncFcmTokenToBackend();
    });

    return () => {
      unsubOnMessage();
      unsubOnOpen();
      unsubTokenRefresh();
    };
  } catch (e) {
    return () => {};
  }
}

export async function handleFirebaseBackgroundMessage(remoteMessage) {
  // Android already posts notification payloads when the app is in the background.
  if (Platform.OS === 'android' && remoteMessage?.notification) return;
  const payload = toCustomPayload(remoteMessage);
  if (!await handleReminderFallback(payload)) await handleIncomingRemotePayload(payload);
}
