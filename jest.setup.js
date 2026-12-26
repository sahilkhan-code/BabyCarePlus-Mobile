jest.mock('@react-native-firebase/analytics', () => () => ({
  logEvent: jest.fn(),
  logScreenView: jest.fn(),
  setUserId: jest.fn(),
}), { virtual: true });

jest.mock('@react-native-firebase/crashlytics', () => () => ({
  setUserId: jest.fn(),
  log: jest.fn(),
  recordError: jest.fn(),
  setAttribute: jest.fn(),
}), { virtual: true });

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }) => React.createElement(View, null, children),
    ScrollView: View,
    Gesture: {
      Pan: () => ({
        onStart() { return this; },
        onUpdate() { return this; },
        onEnd() { return this; },
      }),
    },
  };
});

jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native-encrypted-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    signOut: jest.fn(() => Promise.resolve()),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
    signIn: jest.fn(() => Promise.resolve({})),
  },
}));

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true })),
  useNetInfo: jest.fn(() => ({ isConnected: true, isInternetReachable: true })),
}));

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    getNotificationSettings: jest.fn(() => Promise.resolve({ authorizationStatus: 1, android: { alarm: 1 } })),
    getDisplayedNotifications: jest.fn(() => Promise.resolve([])),
    getTriggerNotifications: jest.fn(() => Promise.resolve([])),
    requestPermission: jest.fn(() => Promise.resolve({ authorizationStatus: 1 })),
    createChannel: jest.fn(() => Promise.resolve('general')),
    displayNotification: jest.fn(() => Promise.resolve()),
    createTriggerNotification: jest.fn(() => Promise.resolve()),
    onForegroundEvent: jest.fn(() => jest.fn()),
    cancelNotification: jest.fn(() => Promise.resolve()),
    cancelTriggerNotification: jest.fn(() => Promise.resolve()),
  },
  AndroidNotificationSetting: { ENABLED: 1, DISABLED: 0 },
  AlarmType: { SET_EXACT_AND_ALLOW_WHILE_IDLE: 3 },
  AndroidImportance: { HIGH: 4 },
  AndroidStyle: { BIGPICTURE: 'BIGPICTURE' },
  EventType: { PRESS: 'PRESS', DELIVERED: 'DELIVERED', DISMISSED: 'DISMISSED' },
  TriggerType: { TIMESTAMP: 'TIMESTAMP' },
}));

jest.mock('@react-native-firebase/messaging', () => () => ({
  getToken: jest.fn(() => Promise.resolve('test-fcm-token')),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn(() => Promise.resolve(null)),
  onTokenRefresh: jest.fn(() => jest.fn()),
  setBackgroundMessageHandler: jest.fn(),
}));

jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-image-crop-picker', () => ({
  openCropper: jest.fn(),
  openPicker: jest.fn(() => Promise.reject(new Error('cancelled'))),
}));
jest.mock('react-native-biometrics', () => jest.fn(() => ({
  simplePrompt: jest.fn(() => Promise.resolve({ success: true })),
})));
jest.mock('react-native-reanimated-carousel', () => 'Carousel');
jest.mock('react-native-responsive-screen', () => ({
  widthPercentageToDP: jest.fn((value) => Number(value)),
  heightPercentageToDP: jest.fn((value) => Number(value)),
}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
