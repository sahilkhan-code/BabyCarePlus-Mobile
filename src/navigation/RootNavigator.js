import React, { useContext } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AuthContext } from '../context/AuthContext';

import AuthStack from './AuthStack';
import AppDrawer from './AppDrawer';

import SetPinScreen from '../screens/lock/SetPinScreen';
import PinUnlockScreen from '../screens/lock/PinUnlockScreen';
import GiveDoseScreen from '../screens/GiveDoseScreen';
import MedicineHistoryScreen from '../screens/MedicineHistoryScreen';
import { useAppTheme } from '../context/AppThemeContext';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const {
    token,
    loading,
    appLockEnabled,
    lockReady,
    isUnlocked,
  } = useContext(AuthContext);
  const { colors } = useAppTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.backgroundF5F7 }}>
        <ActivityIndicator size="large" color={colors.blueTheme} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>

      {!token && (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
      {token && appLockEnabled && !lockReady && (
        <Stack.Screen name="SetPin" component={SetPinScreen} />
      )}

      {token && appLockEnabled && lockReady && !isUnlocked && (
        <Stack.Screen
          name="PinUnlock"
          component={PinUnlockScreen}
        />
      )}

      {token && (!appLockEnabled || isUnlocked) && (
        <>
          <Stack.Screen name="App" component={AppDrawer} />
          <Stack.Screen name="GiveDose" component={GiveDoseScreen} />
          <Stack.Screen name="MedicineHistory" component={MedicineHistoryScreen} />
        </>
      )}

    </Stack.Navigator>
  );
}
