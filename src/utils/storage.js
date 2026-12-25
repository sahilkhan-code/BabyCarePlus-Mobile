import EncryptedStorage from 'react-native-encrypted-storage';

const SESSION_KEY = 'AUTH_SESSION';
let session = null;

export const getAuth = () => session;
export const getPushToken = () => EncryptedStorage.getItem('PUSH_TOKEN');

export const restoreAuth = async () => {
  const raw = await EncryptedStorage.getItem(SESSION_KEY);
  const stored = raw && JSON.parse(raw);
  if (stored?.user?.id && stored.token && stored.refreshToken) session = stored;
  return session;
};

export const saveAuth = async (user, token, refreshToken) => {
  if (!user?.id || !token || !refreshToken) throw new Error('Incomplete session');
  const next = { user, token, refreshToken };
  session = next;
  try {
    await EncryptedStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch (error) {
    if (session === next) session = null;
    throw error;
  }
};

export const clearAuth = async () => {
  session = null;
  await EncryptedStorage.clear();
};
