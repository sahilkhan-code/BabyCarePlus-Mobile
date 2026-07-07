import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EncryptedStorage from 'react-native-encrypted-storage';
import API from '../api';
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
    const authToken = await EncryptedStorage.getItem('AUTH_TOKEN');
    if (!authToken) return null;

    const token = await messaging().getToken();
    if (!token) return null;
    const res = await API.notifications.registerToken(
      {
        token,
        platform: Platform.OS,
      },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      }
    );
    if (res?.success) {
    } else {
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
      await showCustomPushNotification(payload);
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
  const payload = toCustomPayload(remoteMessage);
  await handleIncomingRemotePayload(payload);
}
