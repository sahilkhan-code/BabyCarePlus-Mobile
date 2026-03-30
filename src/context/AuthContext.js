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

export let authToken = null;

export const AuthContext = createContext();

const PIN_KEY = 'APP_LOCK_PIN';
const BIOMETRIC_KEY = 'APP_LOCK_BIOMETRIC';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activeChild, setActiveChild] = useState(null);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [lockReady, setLockReady] = useState(false); // PIN exists or not
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restoreSession();
  }, []);

  /* ================= RESTORE SESSION ================= */
  const restoreSession = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('AUTH_USER');
      const storedToken = await AsyncStorage.getItem('AUTH_TOKEN');
      const storedChild = await AsyncStorage.getItem('ACTIVE_CHILD');

      const storedPin = await EncryptedStorage.getItem(PIN_KEY);
      const storedBiometric = await EncryptedStorage.getItem(BIOMETRIC_KEY);

      if (storedToken) {
        authToken = storedToken;
        setToken(storedToken);
        syncFcmTokenToBackend();
        try {
          const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          if (timeZone) {
            API.user.updatePreferences({ timeZone });
          }
        } catch (err) {
        }
      }

      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }

      if (storedChild) {
        setActiveChild(JSON.parse(storedChild));
      } else if (storedToken) {
        const res = await API.children.list();
        if (res.success && res.data.length > 0) {
          setActiveChild(res.data[0]);
          await AsyncStorage.setItem(
            'ACTIVE_CHILD',
            JSON.stringify(res.data[0])
          );
        }
      }

      if (storedPin) {
        setLockReady(true);
        setIsUnlocked(false);
      } else {
        setLockReady(false);
        setIsUnlocked(true);
      }

      if (storedBiometric) {
        setBiometricEnabled(storedBiometric === 'true');
      }
    } catch (e) {
      recordError(e, { area: 'auth_restore_session' });
    } finally {
      setLoading(false);
    }
  };

  /* ================= LOGIN ================= */
  const login = async (user, token) => {
    if (!user || !token) {
      console.error('❌ Invalid login payload', user, token);
      return;
    }

    authToken = token;

    setUser(user);
    setToken(token);

    await AsyncStorage.setItem('AUTH_USER', JSON.stringify(user));
    await AsyncStorage.setItem('AUTH_TOKEN', token);
    setAnalyticsUser(String(user.id));
    setCrashUser(String(user.id));

    syncFcmTokenToBackend();
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timeZone) {
        API.user.updatePreferences({ timeZone });
      }
    } catch (err) {
    }

    const storedPin = await EncryptedStorage.getItem(PIN_KEY);
    if (!storedPin) {
      setLockReady(false);
      setIsUnlocked(false);
    }
  };

  /* ================= LOGOUT ================= */
  const logout = async () => {
    authToken = null;

    setUser(null);
    setToken(null);
    setActiveChild(null);
    setIsUnlocked(false);
    setLockReady(false);
    setBiometricEnabled(false);

    await AsyncStorage.clear();
    await EncryptedStorage.clear();
    setAnalyticsUser(null);
    setCrashUser(null);

    try {
      await GoogleSignin.signOut();
    } catch (err) {
      // Ignore if no Google session exists.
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

  /* ================= SWITCH CHILD ================= */
  const switchChild = async (child) => {
    setActiveChild(child);
    await AsyncStorage.setItem('ACTIVE_CHILD', JSON.stringify(child));
  };

  /* ================= APP LOCK HELPERS ================= */

  const enableBiometric = async (value) => {
    setBiometricEnabled(value);
    await EncryptedStorage.setItem(BIOMETRIC_KEY, JSON.stringify(value));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeChild,
        loading,
        isUnlocked,
        setIsUnlocked,
        lockReady,
        biometricEnabled,
        enableBiometric,
        login,
        logout,
        switchChild,
        setLockReady 
      }}>
      {children}
    </AuthContext.Provider>
  );
}
