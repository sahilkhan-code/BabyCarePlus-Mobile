/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('../src/navigation/RootNavigator', () => 'RootNavigator');
jest.mock('../src/components/FeedingLiveToast', () => 'FeedingLiveToast');
jest.mock('../src/components/SleepLiveToast', () => 'SleepLiveToast');
jest.mock('../src/components/Common/VersionUpdateModal', () => 'VersionUpdateModal');
jest.mock('../src/components/Common/ConnectivityToast', () => 'ConnectivityToast');
jest.mock('../src/services/versionControlService', () => ({
  checkVersionUpdate: jest.fn(() => Promise.resolve({ shouldShow: false })),
}));
jest.mock('../src/services/pushNotificationService', () => ({
  registerPushListeners: jest.fn(() => jest.fn()),
}));
jest.mock('../src/services/firebaseMessagingService', () => ({
  initFirebaseMessaging: jest.fn(() => Promise.resolve(jest.fn())),
  handleFirebaseBackgroundMessage: jest.fn(),
  syncFcmTokenToBackend: jest.fn(),
}));

import App from '../App';

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
