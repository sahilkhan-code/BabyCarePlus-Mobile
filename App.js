import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import {
  NavigationContainer,
  createNavigationContainerRef,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { AppState, Linking, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context'; // ⭐ ADD THIS
import packageJson from './package.json';

import { store } from './src/store';
import RootNavigator from './src/navigation/RootNavigator';

import { AuthProvider } from './src/context/AuthContext';
import { AlertProvider, useAlert } from './src/context/AlertContext';
import { LoaderProvider, useLoader } from './src/context/LoaderContext';
import GlobalAlert from './src/components/Common/GlobalAlert';
import GlobalLoader from './src/components/Common/GlobalLoader';
import RNBootSplash from 'react-native-bootsplash';

import { FeedRunningProvider } from './src/context/FeedRunningContext';
import { SleepRunningProvider } from './src/context/SleepRunningContext';
import FeedingLiveToast from './src/components/FeedingLiveToast';
import SleepLiveToast from './src/components/SleepLiveToast';
import VersionUpdateModal from './src/components/Common/VersionUpdateModal';
import { checkVersionUpdate } from './src/services/versionControlService';
import {
  registerPushListeners,
} from './src/services/pushNotificationService';
import { ConnectivityProvider } from './src/context/ConnectivityContext';
import ConnectivityToast from './src/components/Common/ConnectivityToast';
import { initFirebaseMessaging } from './src/services/firebaseMessagingService';
import AppErrorBoundary from './src/components/Common/AppErrorBoundary';
import { trackScreenView, setAnalyticsUser } from './src/services/analyticsService';
import { recordError, setCrashUser } from './src/services/crashService';
import { AuthContext } from './src/context/AuthContext';
import { AppThemeProvider, useAppTheme } from './src/context/AppThemeContext';
import API from './src/api';
import eventBus from './src/utils/eventBus';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { showAlert } from './src/context/AlertContext';
import { syncMedicineDoseNotifications } from './src/services/medicineNotificationService';
import { syncNotificationState } from './src/services/notificationSyncService';

const PENDING_INVITE_TOKEN_KEY = 'PENDING_INVITE_TOKEN';

const navigationRef = createNavigationContainerRef();

const navigateFromNotification = (payload = {}) => {
  if (!navigationRef.isReady()) return;

  const data = payload?.data || {};
  const type = data?.type;

  switch (type) {
    case 'week':
      navigationRef.navigate('App', { screen: 'BabyWeekScreen' });
      return;

    case 'reminder_custom':
      navigationRef.navigate('App', { screen: 'Reminders' });
      return;

    case 'reminder_vaccine':
      navigationRef.navigate('App', {
        screen: 'Home',
        params: { screen: 'Vaccines' },
      });
      return;

    case 'reminder_feed':
    case 'reminder_sleep':
    case 'reminder_diaper':
    case 'daily':
      navigationRef.navigate('App', {
        screen: 'Home',
        params: { screen: 'Dashboard' },
      });
      return;
    case 'reminder_medicine':
    case 'reminder_medicine_missed':
      if (!data.childId || !data.doseId) {
        showAlert({ title: 'Dose unavailable', message: 'Check the medicine schedule before logging a dose.' });
        return;
      }
      navigationRef.navigate('GiveDose', {
        doseId: data?.doseId || null,
        childId: data?.childId || null,
        medicineId: data?.medicineId || null,
      });
      return;

    default:
      // Safe fallback for unknown future notification types.
      navigationRef.navigate('App', {
        screen: 'Home',
        params: { screen: 'Dashboard' },
      });
  }
};

/* ---------------- APP WITH MODALS ---------------- */

function AppWithModals() {
  const { loading, message } = useLoader();
  const { alert, handleConfirm, handleCancel } = useAlert();
  const { user, token, isUnlocked, activeChild, switchChild } = useContext(AuthContext);
  const { colors, isDark } = useAppTheme();
  const childSelection = useRef({ activeChild, switchChild });
  useEffect(() => {
    childSelection.current = { activeChild, switchChild };
  }, [activeChild, switchChild]);
  const lastScreenName = useRef('');
  const appStateRef = useRef(AppState.currentState);

  const [updateInfo, setUpdateInfo] = useState({
    visible: false,
    isForce: false,
    title: '',
    message: '',
    playStoreUrl: '',
  });

  const processInviteToken = useCallback(async (inviteToken) => {
    const tokenValue = String(inviteToken || '').trim();
    if (!tokenValue) return;

    if (!token || !isUnlocked) {
      await AsyncStorage.setItem(PENDING_INVITE_TOKEN_KEY, tokenValue);
      eventBus.emit('INVITE_TOKEN_RECEIVED', { token: tokenValue, pending: true });
      return;
    }

    const res = await API.children.acceptInvite(tokenValue);
    if (res.success) {
      const acceptedChildId = Number(res?.data?.data?.childId || 0);
      const listRes = await API.children.list();
      if (listRes.success) {
        const rows = Array.isArray(listRes.data) ? listRes.data : [];
        const acceptedChild = acceptedChildId
          ? rows.find((c) => Number(c.id) === acceptedChildId)
          : null;

        if (acceptedChild && Number(activeChild?.id) !== Number(acceptedChild.id)) {
          await switchChild(acceptedChild);
        }
        eventBus.emit('CHILDREN_UPDATED', { children: rows, acceptedChildId });
      }

      await AsyncStorage.removeItem(PENDING_INVITE_TOKEN_KEY);
      showAlert({ title: 'Invite accepted', message: 'Child collaboration added to your account.' });
      eventBus.emit('INVITE_TOKEN_RECEIVED', { token: tokenValue, accepted: true });
    } else {
      showAlert({ title: 'Invite failed', message: res.error || 'Could not accept invite' });
      eventBus.emit('INVITE_TOKEN_RECEIVED', { token: tokenValue, accepted: false });
    }
  }, [token, isUnlocked, activeChild?.id, switchChild]);

  const parseInviteTokenFromUrl = (url) => {
    if (!url) return null;
    try {
      const parsed = new URL(url);
      return parsed.searchParams.get('token');
    } catch {
      const match = String(url).match(/[?&]token=([^&]+)/i);
      return match ? decodeURIComponent(match[1]) : null;
    }
  };

  useEffect(() => {
    const initVersionCheck = async () => {
      const result = await checkVersionUpdate(packageJson.version);
      if (result.shouldShow) {
        setUpdateInfo({
          visible: true,
          isForce: result.isForce,
          title: result.title,
          message: result.message,
          playStoreUrl: result.playStoreUrl,
        });
      }
    };

    initVersionCheck();
  }, []);

  useEffect(() => {
    const userId = user?.id ? String(user.id) : null;
    setAnalyticsUser(userId);
    setCrashUser(userId);
  }, [user?.id]);

  useEffect(() => {
    if (!token || !isUnlocked) return;

    let disposed = false;
    let request = 0;
    const open = async notification => {
      if (disposed) return;
      const id = ++request;
      const childId = notification?.data?.childId;
      try {
        if (childId && String(childSelection.current.activeChild?.id) !== String(childId)) {
          const result = await API.children.list();
          if (disposed || id !== request) return;
          const child = result.success && result.data.find(row => String(row.id) === String(childId));
          if (!child) {
            showAlert({ title: 'Cannot open notification', message: result.error || 'This child is unavailable.' });
            return;
          }
          await childSelection.current.switchChild(child);
        }
        if (!disposed && id === request) navigateFromNotification(notification);
      } catch {
        showAlert({ title: 'Cannot open notification', message: 'Please check the selected child and try again.' });
      }
    };
    const unsubscribeNotifee = registerPushListeners(open);
    const firebase = initFirebaseMessaging(open);
    return () => {
      disposed = true;
      firebase.then(unsubscribe => unsubscribe?.());
      unsubscribeNotifee();
    };
  }, [token, isUnlocked]);

  useEffect(() => {
    if (!token || !isUnlocked) return;

    syncNotificationState({
      force: true,
    }).catch(() => {});

    const syncReminders = result => {
      if (result?.remindersChanged) {
        syncNotificationState({ force: true }).catch(() => {});
      }
    };
    const syncMedicines = event => {
      if (['member', 'child', 'medicine', 'dose'].includes(event.entity)) {
        syncMedicineDoseNotifications().catch(() => {});
      }
    };
    eventBus.on('CHILD_SYNC', syncMedicines);
    eventBus.on('CHILD_ACCESS_CHANGED', syncMedicines);
    eventBus.on('OFFLINE_SYNCED', syncReminders);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        syncNotificationState({
          // Exact alarm access may have changed during a short trip to Settings.
          force: true,
        }).catch(() => {});
      }
      appStateRef.current = nextState;
    });

    return () => {
      eventBus.off('CHILD_SYNC', syncMedicines);
      eventBus.off('CHILD_ACCESS_CHANGED', syncMedicines);
      eventBus.off('OFFLINE_SYNCED', syncReminders);
      sub.remove();
    };
  }, [token, isUnlocked, activeChild?.id]);

  useEffect(() => {
    const handleDeepLinkUrl = async (rawUrl) => {
      if (!rawUrl) return;
      if (String(rawUrl).includes('reset-password')) {
        const resetToken = parseInviteTokenFromUrl(rawUrl);
        if (resetToken) {
          const navigateToReset = () => {
            if (navigationRef.isReady()) {
              navigationRef.navigate('Auth', {
                screen: 'ResetPassword',
                params: { token: resetToken },
              });
            } else {
              setTimeout(navigateToReset, 300);
            }
          };
          navigateToReset();
        }
        return;
      }

      const inviteToken = parseInviteTokenFromUrl(rawUrl);
      if (!inviteToken) return;
      await processInviteToken(inviteToken);
    };

    const handleUrl = ({ url }) => {
      handleDeepLinkUrl(url);
    };

    Linking.getInitialURL().then((url) => {
      handleDeepLinkUrl(url);
    });

    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, [processInviteToken]);

  useEffect(() => {
    if (!token || !isUnlocked) return;
    const consumePending = async () => {
      const pendingToken = await AsyncStorage.getItem(PENDING_INVITE_TOKEN_KEY);
      if (pendingToken) {
        await processInviteToken(pendingToken);
      }
    };
    consumePending();
  }, [token, isUnlocked, processInviteToken]);

  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    dark: isDark,
    colors: {
      ...baseTheme.colors,
      primary: colors.blueTheme,
      background: colors.backgroundF5F7,
      card: colors.whiteFF,
      text: colors.black07,
      border: colors.greyD1,
      notification: colors.redCancel,
    },
  };

  return (
    <>
      <ConnectivityProvider>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={colors.backgroundF5F7}
        />
        <NavigationContainer
          theme={navigationTheme}
          ref={navigationRef}
          onReady={() => {
            const route = navigationRef.getCurrentRoute();
            const screenName = route?.name || '';
            if (!screenName) return;
            lastScreenName.current = screenName;
            trackScreenView(screenName);
          }}
          onStateChange={() => {
            const route = navigationRef.getCurrentRoute();
            const screenName = route?.name || '';
            if (!screenName || screenName === lastScreenName.current) return;
            lastScreenName.current = screenName;
            trackScreenView(screenName);
          }}
        >
          <RootNavigator />
        </NavigationContainer>
        <ConnectivityToast />
      </ConnectivityProvider>

      {token && isUnlocked && activeChild?.id != null ? (
        <>
          <FeedingLiveToast navigation={navigationRef} childId={activeChild.id} />
          <SleepLiveToast navigation={navigationRef} childId={activeChild.id} />
        </>
      ) : null}

      <GlobalLoader visible={loading} message={message} />

      <GlobalAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        confirmText={alert.confirmText}
        cancelText={alert.cancelText}
        isConfirmation={alert.isConfirmation}
      />

      <VersionUpdateModal
        visible={updateInfo.visible}
        title={updateInfo.title}
        message={updateInfo.message}
        isForce={updateInfo.isForce}
        onCancel={() => {
          if (!updateInfo.isForce) {
            setUpdateInfo(prev => ({ ...prev, visible: false }));
          }
        }}
        onUpdate={async () => {
          const canOpen = await Linking.canOpenURL(updateInfo.playStoreUrl);
          if (canOpen) await Linking.openURL(updateInfo.playStoreUrl);
        }}
      />
    </>
  );
}

/* ---------------- MAIN APP ---------------- */

export default function App() {
  useEffect(() => {
    const defaultErrorHandler =
      global.ErrorUtils && typeof global.ErrorUtils.getGlobalHandler === 'function'
        ? global.ErrorUtils.getGlobalHandler()
        : null;

    if (global.ErrorUtils && typeof global.ErrorUtils.setGlobalHandler === 'function') {
      global.ErrorUtils.setGlobalHandler((error, isFatal) => {
        recordError(error, { area: 'global_error_handler', fatal: isFatal ? 'yes' : 'no' });
        if (defaultErrorHandler) {
          defaultErrorHandler(error, isFatal);
        }
      });
    }

    const init = async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
      RNBootSplash.hide({ fade: true });
    };
    init();

    return () => {
      if (global.ErrorUtils && defaultErrorHandler && typeof global.ErrorUtils.setGlobalHandler === 'function') {
        global.ErrorUtils.setGlobalHandler(defaultErrorHandler);
      }
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppErrorBoundary>
          <Provider store={store}>
            <AuthProvider>
              <AppThemeProvider>
                <LoaderProvider>
                  <AlertProvider>
                    <FeedRunningProvider>
                      <SleepRunningProvider>
                        <AppWithModals />
                      </SleepRunningProvider>
                    </FeedRunningProvider>
                  </AlertProvider>
                </LoaderProvider>
              </AppThemeProvider>
            </AuthProvider>
          </Provider>
        </AppErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
