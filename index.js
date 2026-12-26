import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import { recordReminderEvent } from './src/services/reminderDelivery';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import { handleFirebaseBackgroundMessage } from './src/services/firebaseMessagingService';
import { recordError } from './src/services/crashService';

notifee.onBackgroundEvent(recordReminderEvent);
notifee.onForegroundEvent(recordReminderEvent);
messaging().setBackgroundMessageHandler(handleFirebaseBackgroundMessage);

if (typeof global !== 'undefined') {
  global.onunhandledrejection = (event) => {
    const reason = event?.reason instanceof Error ? event.reason : new Error(String(event?.reason || 'Unhandled rejection'));
    recordError(reason, { area: 'unhandled_rejection' });
  };
}

AppRegistry.registerComponent(appName, () => App);
