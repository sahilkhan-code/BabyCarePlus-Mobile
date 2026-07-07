import React, { useCallback, useEffect, useContext, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { authenticateBiometric } from '../../services/biometric';
import AppButton from '../../components/Common/AppButton';
import { AuthContext } from '../../context/AuthContext';
import { showAlert } from '../../context/AlertContext';
import fonts from '../../theme/fonts';
import { hp } from '../../components/Common/HeightWidthRation';
import colors from '../../theme/colors';

export default function BiometricLockScreen({ navigation }) {
  const { setIsUnlocked } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);

  const unlock = useCallback(async () => {
    if (loading) return;

    try {
      setLoading(true);
      const ok = await authenticateBiometric();

      if (ok) {
        setIsUnlocked(true);              
        navigation.replace('Home');     
      }
    } catch (e) {
      showAlert({ title: 'Authentication failed' });
    } finally {
      setLoading(false);
    }
  }, [loading, navigation, setIsUnlocked]);

  useEffect(() => {
    unlock();
  }, [unlock]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unlock BabyCare+</Text>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <AppButton title="Unlock" onPress={unlock} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.backgroundF5F7,
  },
  title: {
    fontSize: fonts.size.font20,
    fontFamily: fonts.type.bold,
    marginBottom: hp(20),
  },
});
