import notifee, {
  AndroidImportance,
  AndroidStyle,
  EventType,
  TriggerType,
} from '@notifee/react-native';

const DEFAULT_CHANNEL_ID = 'general';

/* ---------------- PERMISSION ---------------- */

export async function requestPushPermission() {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= 1;
}

/* ---------------- CHANNEL SETUP ---------------- */

export async function ensurePushChannels() {
  await notifee.createChannel({
    id: DEFAULT_CHANNEL_ID,
    name: 'General',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });
}

/* ---------------- SHOW INSTANT NOTIFICATION ---------------- */

export async function showCustomPushNotification(payload = {}) {
  await ensurePushChannels();

  const {
    id,
    title = 'BabyCarePlus',
    body = '',
    data = {},
    channelId = DEFAULT_CHANNEL_ID,
    color = '#2563EB',
    smallIcon = 'ic_launcher', // must exist in drawable
    picture, // optional big picture URL
    pressActionId = 'default',
  } = payload;

  const safePicture =
    typeof picture === 'string' && picture.startsWith('http')
      ? picture
      : undefined;

  const androidStyle = safePicture
    ? {
        type: AndroidStyle.BIGPICTURE,
        picture: safePicture,
      }
    : undefined;

  await notifee.displayNotification({
    id: id || Date.now().toString(),
    title,
    body,
    data,

    android: {
      channelId,
      smallIcon,
      color,
      pressAction: { id: pressActionId },
      importance: AndroidImportance.HIGH,
      style: androidStyle,
    },

    ios: {
      foregroundPresentationOptions: {
        alert: true,
        badge: true,
        sound: true,
      },
    },
  });
}

/* ---------------- SCHEDULE NOTIFICATION ---------------- */

export async function scheduleCustomPushNotification(
  payload = {},
  fireAtMs,
) {
  await ensurePushChannels();

  await notifee.createTriggerNotification(
    {
      title: payload.title || 'BabyCarePlus',
      body: payload.body || '',
      data: payload.data || {},
      android: {
        channelId: payload.channelId || DEFAULT_CHANNEL_ID,
        smallIcon: payload.smallIcon || 'ic_launcher',
        color: payload.color || '#2563EB',
        pressAction: { id: payload.pressActionId || 'default' },
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp: fireAtMs,
    },
  );
}

/* ---------------- FOREGROUND CLICK LISTENER ---------------- */

export function registerPushListeners(onPress) {
  return notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS && onPress) {
      onPress(detail?.notification);
    }
  });
}

/* ---------------- HANDLE FCM PAYLOAD ---------------- */

export async function handleIncomingRemotePayload(remotePayload) {
  await showCustomPushNotification({
    title:
      remotePayload?.notification?.title ||
      remotePayload?.title,
    body:
      remotePayload?.notification?.body ||
      remotePayload?.body,
    data: remotePayload?.data || {},
    picture: remotePayload?.data?.picture,
  });
}