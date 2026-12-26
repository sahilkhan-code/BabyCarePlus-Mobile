import React, { createContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAuth, getAuth, getPushToken, restoreAuth, saveAuth } from '../utils/storage';
import { setLocalAlerts } from '../services/localAlerts';
import { refreshSessionToken } from '../api/apiClients';
import { sanitizeLegacyQueue, clearUserQueue } from '../services/offlineQueueService';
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
      await sanitizeLegacyQueue().catch(error => recordError(error, { area: 'legacy_queue' }));
      const stored = await restoreAuth();
      if (!stored) return;
      const storedToken = stored.token;
      const parsedStoredChild = safeParse(await AsyncStorage.getItem('ACTIVE_CHILD'));

      const [storedPin, storedBiometricEnabled, storedAppLockEnabled] = await Promise.all([
        getPin(),
        isBiometricEnabled(),
        isAppLockEnabled(),
      ]);

      setAppLockEnabledState(storedAppLockEnabled);
      setBiometricEnabled(storedBiometricEnabled);
      setLockReady(!!storedPin && storedAppLockEnabled);
      setIsUnlocked(!storedAppLockEnabled);

      if (storedToken) {
        setUser(stored.user);
        setToken(storedToken);
        connectRealtime(storedToken);
        syncFcmTokenToBackend();
      }

      if (storedToken) {
        const res = await API.children.list();
        if (getAuth()?.user.id !== stored.user.id) return;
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

    } catch (e) {
      recordError(e, { area: 'auth_restore_session' });
    } finally {
      setLoading(false);
    }
  };

  const updatePhoto = async photo => {
    const owner = getAuth()?.user.id;
    if (!owner) return;
    const data = new FormData();
    data.append('profilePic', photo);
    const result = await API.user.updatePhoto(data);
    const current = getAuth();
    if (current?.user.id !== owner) return;
    const profilePic = result.data?.data?.profilePic;
    if (!result.success || !profilePic) throw new Error('Photo upload failed');
    const updated = { ...current.user, profilePic };
    await saveAuth(updated, current.token, current.refreshToken);
    if (getAuth()?.user === updated) setUser(updated);
  };

  const login = async (userData, tokenValue, refreshToken) => {
    const [storedPin, storedAppLockEnabled, biometric] = await Promise.all([
      getPin(), isAppLockEnabled(), isBiometricEnabled(),
    ]);
    await AsyncStorage.multiRemove(['AUTH_USER', 'ACTIVE_CHILD']);
    await saveAuth(userData, tokenValue, refreshToken);
    setAppLockEnabledState(storedAppLockEnabled);
    setBiometricEnabled(biometric);
    setLockReady(!!storedPin && storedAppLockEnabled);
    setIsUnlocked(!storedAppLockEnabled);
    setUser(userData);
    setToken(tokenValue);
    connectRealtime(tokenValue);
    setAnalyticsUser(String(userData.id));
    setCrashUser(String(userData.id));

    const res = await API.children.list();
    if (getAuth()?.user.id !== userData.id) return;
    await switchChild(res.success ? res.data[0] : null);

    syncFcmTokenToBackend();
  };

  const logout = async ({ localOnly = false, deleted = false } = {}) => {
    const userId = getAuth()?.user.id;
    if (!localOnly && userId) {
      try {
        await API.user.logout(await getPushToken());
      } catch {
        // Local sign-out must work offline.
      }
    }
    const clearing = clearAuth();
    setUser(null);
    setToken(null);
    setActiveChild(null);
    setAppLockEnabledState(false);
    setIsUnlocked(false);
    setLockReady(false);
    setBiometricEnabled(false);
    disconnectRealtime();

    await setLocalAlerts(false).catch(error => recordError(error, { area: 'clear_local_alarms' }));
    await clearing;
    await AsyncStorage.multiRemove(['AUTH_USER', 'ACTIVE_CHILD']);
    if (deleted && userId) await clearUserQueue(userId);
    setAnalyticsUser(null);
    setCrashUser(null);

    try {
      await GoogleSignin.signOut();
    } catch (err) {
    }
  };

  useEffect(() => {
    const onUnauthorized = async () => {
      if (!getAuth()) return;
      await logout({ localOnly: true });
      showAlert({ title: 'Session expired', message: 'Please sign in again.' });
    };
    const onRefresh = (value) => {
      const current = getAuth();
      if (current?.token !== value) return;
      setUser(current.user);
      setToken(value);
      connectRealtime(value);
    };
    eventBus.on('AUTH_UNAUTHORIZED', onUnauthorized);
    eventBus.on('AUTH_REFRESHED', onRefresh);
    return () => {
      eventBus.off('AUTH_UNAUTHORIZED', onUnauthorized);
      eventBus.off('AUTH_REFRESHED', onRefresh);
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => {
      refreshSessionToken(token).catch(() => {
        // Offline sessions retry on the next authenticated request.
      });
    }, 14 * 60 * 1000);
    return () => clearInterval(timer);
  }, [token]);

  useEffect(() => {
    if (!token || !activeChild?.id) return;
    joinChildRoom(activeChild.id);
  }, [token, activeChild?.id]);

  const switchChild = useCallback(async (child) => {
    if (activeChild?.id && activeChild.id !== child?.id) leaveChildRoom(activeChild.id);
    setActiveChild(child || null);
    if (!child?.id) {
      await AsyncStorage.removeItem('ACTIVE_CHILD');
      return;
    }
    await AsyncStorage.setItem('ACTIVE_CHILD', JSON.stringify(child));
    joinChildRoom(child.id);
  }, [activeChild?.id]);

  useEffect(() => {
    let active = true;
    const refreshAccess = async ({ childId, entity, payload, action }) => {
      if (childId !== activeChild?.id) return;
      if (entity === 'member' && payload?.memberUserId !== user?.id) return;
      const res = await API.children.list();
      if (!active || user?.id !== getAuth()?.user.id) return;
      if (!res.success) {
        if (action === 'deleted' || action === 'removed') await switchChild(null);
        return;
      }
      eventBus.emit('CHILDREN_UPDATED', { children: res.data });
      await switchChild(res.data.find(child => child.id === childId) || res.data[0] || null);
    };
    eventBus.on('CHILD_ACCESS_CHANGED', refreshAccess);
    return () => {
      active = false;
      eventBus.off('CHILD_ACCESS_CHANGED', refreshAccess);
    };
  }, [activeChild?.id, switchChild, user?.id]);

  const enableBiometric = async (value) => {
    await storeBiometricEnabled(value);
    setBiometricEnabled(value);
  };

  const setAppLockEnabled = async (value) => {
    const enabled = !!value;
    const pinExists = enabled && !!(await getPin());
    await storeAppLockEnabled(enabled);
    setAppLockEnabledState(enabled);

    if (!enabled) {
      setLockReady(false);
      setIsUnlocked(true);
      return;
    }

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
        updatePhoto,
        logout,
        switchChild,
        setLockReady,
      }}>
      {children}
    </AuthContext.Provider>
  );
}
