import React, { createContext, useState, useEffect, useRef, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EncryptedStorage from 'react-native-encrypted-storage';
import { saveAuthCredentials, getAuthCredentials, clearAuthCredentials } from '../services/auth0Service';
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

import { logoutAuth0 } from '../services/auth0Service';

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

  // Renewal lock: prevents multiple simultaneous credential renewal attempts.
  const renewingToken = useRef(false);
  const renewalResolve = useRef(null);

  const getValidToken = useMemo(() => {
    return async () => {
      // If we already have a non-expired token in state, use it.
      if (token) return token;

      // If a renewal is already in progress, wait for it.
      if (renewingToken.current && renewalResolve.current) {
        try {
          const resolved = await new Promise((resolve) => {
            renewalResolve.current = resolve;
          });
          if (resolved) return resolved;
        } catch {
          // ignore and fall through
        }
      }

      // Try to get valid credentials from the SDK (handles silent renewal).
      try {
        const creds = await getAuthCredentials({ minTtl: 60 });
        if (creds && creds.accessToken) {
          setToken(creds.accessToken);
          // Persist to EncryptedStorage for backward-compatible access.
          await EncryptedStorage.setItem('AUTH_TOKEN', creds.accessToken);
          return creds.accessToken;
        }
      } catch (e) {
        console.warn('getValidToken: could not obtain valid credentials', e);
      }

      // If we reached here and a renewal was started, reject it.
      if (renewingToken.current && renewalResolve.current) {
        renewalResolve.current = null;
        renewingToken.current = false;
      }

      return null;
    };
  }, [token]);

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

    if (!userData.sub) {
      console.error('Login rejected: no Auth0 sub in userData', userData);
      return;
    }

    setAuthToken(tokenValue);
    setToken(tokenValue);

    // Sync the Auth0 avatar (e.g. Google picture from /userinfo) to the
    // backend BEFORE fetching the profile, so getProfile returns the fresh
    // avatar instead of a stale null. Never blocks login on failure.
    if (typeof userData.picture === 'string' && userData.picture.trim()) {
      try {
        await API.user.syncAvatar(userData.picture.trim());
      } catch (e) {
        // Non-fatal: profile fetch below still proceeds.
      }
    }

    let activeUser = userData;
    try {
      const profileRes = await API.user.getProfile();
      if (profileRes?.success && profileRes.data?.user) {
        activeUser = profileRes.data.user;
      }
    } catch (e) {
      // Keep initial userData if profile fetch fails
    }

    setUser(activeUser);
    connectRealtime(tokenValue);

    await AsyncStorage.setItem('AUTH_USER', JSON.stringify(activeUser));
    await EncryptedStorage.setItem('AUTH_TOKEN', tokenValue);
    setAnalyticsUser(String(activeUser.id || ''));
    setCrashUser(String(activeUser.id || ''));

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
      await logoutAuth0();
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
