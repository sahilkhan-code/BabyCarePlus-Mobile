import React, { useContext, useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import {
  NavigationContainer,
  createNavigationContainerRef,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { Linking, StatusBar } from 'react-native';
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
  const { user, token, isUnlocked } = useContext(AuthContext);
  const { colors, isDark } = useAppTheme();
  const lastScreenName = useRef('');

  const [updateInfo, setUpdateInfo] = useState({
    visible: false,
    isForce: false,
    title: '',
    message: '',
    playStoreUrl: '',
  });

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

    let unsubscribeFirebase = null;
    const unsubscribeNotifee = registerPushListeners((notification) => {
      navigateFromNotification(notification);
    });

    const setup = async () => {
      unsubscribeFirebase = await initFirebaseMessaging((remoteMessage) => {
        navigateFromNotification(remoteMessage);
      });
    };

    setup();

    return () => {
      if (unsubscribeFirebase) {
        unsubscribeFirebase();
      }
      unsubscribeNotifee();
    };
  }, [token, isUnlocked]);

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

      <FeedingLiveToast />
      <SleepLiveToast />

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

      {/* <VersionUpdateModal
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
      /> */}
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
      <SafeAreaProvider> {/* ⭐ THIS FIXES YOUR ERROR */}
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
