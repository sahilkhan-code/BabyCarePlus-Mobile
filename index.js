import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import { handleFirebaseBackgroundMessage } from './src/services/firebaseMessagingService';
import { recordError } from './src/services/crashService';

messaging().setBackgroundMessageHandler(handleFirebaseBackgroundMessage);

if (typeof globalThis !== 'undefined') {
  globalThis.onunhandledrejection = (event) => {
    const reason = event?.reason instanceof Error ? event.reason : new Error(String(event?.reason || 'Unhandled rejection'));
    recordError(reason, { area: 'unhandled_rejection' });
  };
}

AppRegistry.registerComponent(appName, () => App);
