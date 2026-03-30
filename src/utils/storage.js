import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'AUTH_TOKEN';
const USER_KEY = 'AUTH_USER';

export const saveAuth = async (token, user) => {
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [USER_KEY, JSON.stringify(user)],
  ]);
};

export const getAuth = async () => {
  const [[, token], [, user]] = await AsyncStorage.multiGet([
    TOKEN_KEY,
    USER_KEY,
]);

  return {
    token,
    user: user ? JSON.parse(user) : null,
  };
};

export const clearAuth = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
};
