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

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const {
    token,
    loading,
    lockReady,
    isUnlocked,
    biometricEnabled,
  } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>

      {!token && (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
      {/* 
      {token && !lockReady && (
        <Stack.Screen name="SetPin" component={SetPinScreen} />
      )}

      {token && lockReady && !isUnlocked && (
        <>
          <Stack.Screen
            name="PinUnlock"
            component={PinUnlockScreen}
          />
        </>
      )}

      {token && isUnlocked && (
        <Stack.Screen name="App" component={AppDrawer} />
      )} */}

      {token && (
        <>
          <Stack.Screen name="App" component={AppDrawer} />
          <Stack.Screen name="GiveDose" component={GiveDoseScreen} />
          <Stack.Screen name="MedicineHistory" component={MedicineHistoryScreen} />
        </>
      )}

    </Stack.Navigator>
  );
}
