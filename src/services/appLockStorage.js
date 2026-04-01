import EncryptedStorage from 'react-native-encrypted-storage';

const PIN_KEY = 'APP_LOCK_PIN';
const BIOMETRIC_KEY = 'APP_LOCK_BIOMETRIC';
const APP_LOCK_ENABLED_KEY = 'APP_LOCK_ENABLED';

export const savePin = async (pin) => {
  await EncryptedStorage.setItem(PIN_KEY, pin);
};

export const getPin = async () => {
  return await EncryptedStorage.getItem(PIN_KEY);
};

export const setBiometricEnabled = async (value) => {
  await EncryptedStorage.setItem(BIOMETRIC_KEY, JSON.stringify(value));
};

export const isBiometricEnabled = async () => {
  const value = await EncryptedStorage.getItem(BIOMETRIC_KEY);
  return value === 'true';
};

export const hasPin = async () => {
  const pin = await getPin();
  return !!pin;
};

export const setAppLockEnabled = async (value) => {
  await EncryptedStorage.setItem(APP_LOCK_ENABLED_KEY, JSON.stringify(!!value));
};

export const isAppLockEnabled = async () => {
  const value = await EncryptedStorage.getItem(APP_LOCK_ENABLED_KEY);
  return value === 'true';
};

export const clearAppLock = async () => {
  await EncryptedStorage.removeItem(PIN_KEY);
  await EncryptedStorage.removeItem(BIOMETRIC_KEY);
  await EncryptedStorage.removeItem(APP_LOCK_ENABLED_KEY);
};
