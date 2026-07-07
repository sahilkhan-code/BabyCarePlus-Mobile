import AsyncStorage from '@react-native-async-storage/async-storage';
import EncryptedStorage from 'react-native-encrypted-storage';

const TOKEN_KEY = 'AUTH_TOKEN';
const USER_KEY = 'AUTH_USER';

export const saveAuth = async (token, user) => {
  await Promise.all([
    EncryptedStorage.setItem(TOKEN_KEY, token),
    AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
  ]);
};

export const getAuth = async () => {
  const [token, user] = await Promise.all([
    EncryptedStorage.getItem(TOKEN_KEY),
    AsyncStorage.getItem(USER_KEY),
  ]);

  return {
    token,
    user: user ? JSON.parse(user) : null,
  };
};

export const clearAuth = async () => {
  await Promise.all([
    EncryptedStorage.removeItem(TOKEN_KEY),
    AsyncStorage.removeItem(USER_KEY),
  ]);
};
