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
