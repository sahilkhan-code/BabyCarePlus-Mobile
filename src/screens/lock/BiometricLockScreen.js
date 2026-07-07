import React, { useCallback, useEffect, useContext } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AppButton from '../../components/Common/AppButton';
import { authenticateBiometric } from '../../services/biometric';
import { AuthContext } from '../../context/AuthContext';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { wp, hp } from '../../components/Common/HeightWidthRation';

export default function BiometricLockScreen({ navigation }) {
  const { setIsUnlocked } = useContext(AuthContext);

  const unlock = useCallback(async () => {
    const ok = await authenticateBiometric();
    if (ok) {
      setIsUnlocked(true);
      navigation.replace('Home');
    }
  }, [navigation, setIsUnlocked]);

  useEffect(() => {
    unlock();
  }, [unlock]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unlock with Biometric</Text>
      <AppButton title="Use PIN Instead" onPress={() => navigation.replace('PinUnlock')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: wp(24),
    backgroundColor: colors.backgroundF5F7,
  },
  title: {
    fontSize: fonts.size.font22,
    fontFamily: fonts.type.bold,
    textAlign: 'center',
    marginBottom: hp(24),
  },
});
