import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EncryptedStorage from 'react-native-encrypted-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import API from '../api';
import eventBus from '../utils/eventBus';
import { syncFcmTokenToBackend } from '../services/firebaseMessagingService';
import { setAnalyticsUser } from '../services/analyticsService';
import { setCrashUser, recordError } from '../services/crashService';
import { showAlert } from './AlertContext';
import {
  getPin,
  isAppLockEnabled,
  isBiometricEnabled,
  setAppLockEnabled as storeAppLockEnabled,
  setBiometricEnabled as storeBiometricEnabled,
} from '../services/appLockStorage';
import {
  connectRealtime,
  disconnectRealtime,
  joinChildRoom,
  leaveChildRoom,
} from '../services/realtimeSyncService';

export let authToken = null;
export const setAuthToken = (value) => {
  authToken = value || null;
};

export const AuthContext = createContext();

const safeParse = (raw) => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activeChild, setActiveChild] = useState(null);

  const [appLockEnabled, setAppLockEnabledState] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [lockReady, setLockReady] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('AUTH_USER');
      const storedToken = await EncryptedStorage.getItem('AUTH_TOKEN');
      const storedChild = await AsyncStorage.getItem('ACTIVE_CHILD');
      const parsedStoredChild = safeParse(storedChild);

      const [storedPin, storedBiometricEnabled, storedAppLockEnabled] = await Promise.all([
        getPin(),
        isBiometricEnabled(),
        isAppLockEnabled(),
      ]);

      if (storedToken) {
        setAuthToken(storedToken);
        setToken(storedToken);
        connectRealtime(storedToken);
        syncFcmTokenToBackend();
        
        // Background token refresh
        API.user.refresh()
          .then((res) => {
            if (res?.success && res.data?.token) {
              const newToken = res.data.token;
              setAuthToken(newToken);
              setToken(newToken);
              EncryptedStorage.setItem('AUTH_TOKEN', newToken);
            }
          })
          .catch(() => {
            // Silently ignore background failures
          });

        try {
          const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          if (timeZone) {
            API.user.updatePreferences({ timeZone });
          }
        } catch (err) {
        }
      }

      if (storedUser) {
        setUser(safeParse(storedUser));
      }

      if (storedToken) {
        const res = await API.children.list();
        if (res.success) {
          const availableChildren = Array.isArray(res.data) ? res.data : [];
          const matchedStored = parsedStoredChild?.id
            ? availableChildren.find((c) => c.id === parsedStoredChild.id)
            : null;
          const selected = matchedStored || availableChildren[0] || null;
          setActiveChild(selected);
          if (selected) {
            await AsyncStorage.setItem('ACTIVE_CHILD', JSON.stringify(selected));
            joinChildRoom(selected.id);
          } else {
            await AsyncStorage.removeItem('ACTIVE_CHILD');
          }
        } else {
          // API failed: fall back to local cached child if present.
          setActiveChild(parsedStoredChild || null);
        }
      } else {
        setActiveChild(null);
      }

      setAppLockEnabledState(storedAppLockEnabled);
      setBiometricEnabled(storedBiometricEnabled);

      if (storedAppLockEnabled) {
        setLockReady(!!storedPin);
        setIsUnlocked(false);
      } else {
        setLockReady(false);
        setIsUnlocked(true);
      }
    } catch (e) {
      recordError(e, { area: 'auth_restore_session' });
    } finally {
      setLoading(false);
    }
  };

  const login = async (userData, tokenValue) => {
    if (!userData || !tokenValue) {
      console.error('Invalid login payload', userData, tokenValue);
      return;
    }

    setAuthToken(tokenValue);

    setUser(userData);
    setToken(tokenValue);
    connectRealtime(tokenValue);

    await AsyncStorage.setItem('AUTH_USER', JSON.stringify(userData));
    await EncryptedStorage.setItem('AUTH_TOKEN', tokenValue);
    setAnalyticsUser(String(userData.id));
    setCrashUser(String(userData.id));

    const storedChild = safeParse(await AsyncStorage.getItem('ACTIVE_CHILD'));
    const res = await API.children.list();
    if (res.success) {
      const availableChildren = Array.isArray(res.data) ? res.data : [];
      const matchedStored = storedChild?.id
        ? availableChildren.find((c) => c.id === storedChild.id)
        : null;
      const selected = matchedStored || availableChildren[0] || null;
      setActiveChild(selected);
      if (selected) {
        await AsyncStorage.setItem('ACTIVE_CHILD', JSON.stringify(selected));
        joinChildRoom(selected.id);
      } else {
        await AsyncStorage.removeItem('ACTIVE_CHILD');
      }
    } else {
      setActiveChild(storedChild || null);
    }

    syncFcmTokenToBackend();
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timeZone) {
        API.user.updatePreferences({ timeZone });
      }
    } catch (err) {
    }

    const [storedPin, storedAppLockEnabled] = await Promise.all([
      getPin(),
      isAppLockEnabled(),
    ]);
    setAppLockEnabledState(storedAppLockEnabled);

    if (!storedAppLockEnabled) {
      setLockReady(false);
      setIsUnlocked(true);
      return;
    }

    setLockReady(!!storedPin);
    setIsUnlocked(false);
  };

  const logout = async () => {
    // Best-effort server-side logout (revokes FCM tokens).
    // Must NOT block local sign-out if the network or server is unavailable.
    try {
      await API.user.logout();
    } catch (err) {
      // Intentionally swallowed — local logout must always succeed.
    }

    setAuthToken(null);

    setUser(null);
    setToken(null);
    setActiveChild(null);
    setAppLockEnabledState(false);
    setIsUnlocked(false);
    setLockReady(false);
    setBiometricEnabled(false);
    disconnectRealtime();

    await AsyncStorage.clear();
    await EncryptedStorage.clear();
    setAnalyticsUser(null);
    setCrashUser(null);

    try {
      await GoogleSignin.signOut();
    } catch (err) {
    }
  };

  useEffect(() => {
    const onUnauthorized = async () => {
      if (!token) return;
      await logout();
      showAlert({
        title: 'Session expired',
        message: 'Please sign in again.',
      });
    };

    eventBus.on('AUTH_UNAUTHORIZED', onUnauthorized);
    return () => eventBus.off('AUTH_UNAUTHORIZED', onUnauthorized);
  }, [token]);

  useEffect(() => {
    if (!token || !activeChild?.id) return;
    joinChildRoom(activeChild.id);
  }, [token, activeChild?.id]);

  const switchChild = async (child) => {
    if (!child?.id) return;
    if (activeChild?.id && activeChild.id !== child.id) {
      leaveChildRoom(activeChild.id);
    }
    setActiveChild(child);
    await AsyncStorage.setItem('ACTIVE_CHILD', JSON.stringify(child));
    joinChildRoom(child.id);
  };

  const enableBiometric = async (value) => {
    setBiometricEnabled(value);
    await storeBiometricEnabled(value);
  };

  const setAppLockEnabled = async (value) => {
    const enabled = !!value;
    await storeAppLockEnabled(enabled);
    setAppLockEnabledState(enabled);

    if (!enabled) {
      setLockReady(false);
      setIsUnlocked(true);
      return;
    }

    const storedPin = await getPin();
    const pinExists = !!storedPin;
    setLockReady(pinExists);
    if (!pinExists) {
      setIsUnlocked(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeChild,
        loading,
        appLockEnabled,
        setAppLockEnabled,
        isUnlocked,
        setIsUnlocked,
        lockReady,
        biometricEnabled,
        enableBiometric,
        login,
        logout,
        switchChild,
        setLockReady,
      }}>
      {children}
    </AuthContext.Provider>
  );
}
