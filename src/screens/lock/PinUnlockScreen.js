import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import PinPad from '../../components/Common/PinPad';
import { authenticateBiometric } from '../../services/biometric';
import { getPin, clearAppLock } from '../../services/appLockStorage';
import { AuthContext } from '../../context/AuthContext';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';
import { useAppTheme } from '../../context/AppThemeContext';

export default function PinUnlockScreen() {
  const { setIsUnlocked, logout, biometricEnabled } = useContext(AuthContext);
  const { isDark } = useAppTheme();
  const palette = getPalette(isDark);

  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [checking, setChecking] = useState(false);
  const [biometricTried, setBiometricTried] = useState(false);

  useEffect(() => {
    const runBiometric = async () => {
      if (!biometricEnabled) return;

      const ok = await authenticateBiometric();
      if (ok) {
        setIsUnlocked(true);
      } else {
        setBiometricTried(true);
      }
    };

    runBiometric();
  }, [biometricEnabled, setIsUnlocked]);

  const unlockWithPin = async (inputPin) => {
    if (checking) return;
    setChecking(true);
    const storedPin = await getPin().catch(() => null);
    if (!storedPin) {
      showAlert({ title: 'Unable to read PIN', message: 'Please retry or sign in again.' });
      setChecking(false);
      setPin('');
      return;
    }

    if (inputPin === storedPin) {
      setIsUnlocked(true);
      setChecking(false);
      return;
    }

    showAlert({ title: 'Incorrect PIN' });
    setPin('');
    setChecking(false);
  };

  const onDigitPress = (digit) => {
    if (checking || pin.length >= 4) return;
    const next = `${pin}${digit}`;
    setPin(next);
    if (next.length === 4) {
      unlockWithPin(next);
    }
  };

  const onBackspacePress = () => {
    if (checking || !pin.length) return;
    setPin((prev) => prev.slice(0, -1));
  };

  const forgotPin = async () => {
    try {
      await clearAppLock();
    } finally {
      await logout();
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.lockIconWrap, { backgroundColor: palette.actionBg }]}>
          <Icon name="lock-outline" size={wp(18)} color={palette.textPrimary} />
        </View>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Enter Passcode</Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          {biometricTried
            ? 'Biometric failed. Enter your 4-digit PIN.'
            : 'Use your PIN to unlock BabyCarePlus.'}
        </Text>
      </View>

      <PinPad
        value={pin}
        isPinVisible={showPin}
        onToggleVisibility={() => setShowPin((prev) => !prev)}
        onDigitPress={onDigitPress}
        onBackspacePress={onBackspacePress}
        disabled={checking}
        palette={palette}
      />

      <TouchableOpacity onPress={forgotPin} style={[styles.forgotWrap, { backgroundColor: palette.actionBg }]}>
        <Text style={styles.forgotText}>Forgot PIN? Reset and sign in again</Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const getPalette = (isDark) => {
  if (isDark) {
    return {
      backgroundGradient: ['#020617', '#0F172A'],
      textPrimary: '#F8FAFC',
      textMuted: '#94A3B8',
      dotBorder: '#334155',
      dotFilled: '#F8FAFC',
      dotValue: '#0F172A',
      keypadBg: '#1E293B',
      keypadText: '#F8FAFC',
      keypadBorder: '#334155',
      actionBg: '#0B1220',
    };
  }

  return {
    backgroundGradient: ['#F8FAFC', '#E2E8F0'],
    textPrimary: '#0F172A',
    textMuted: '#475569',
    dotBorder: '#94A3B8',
    dotFilled: '#0F172A',
    dotValue: '#F8FAFC',
    keypadBg: '#FFFFFF',
    keypadText: '#0F172A',
    keypadBorder: '#CBD5E1',
    actionBg: '#E2E8F0',
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: wp(24),
    paddingTop: hp(70),
    paddingBottom: hp(24),
  },
  header: {
    alignItems: 'center',
  },
  lockIconWrap: {
    width: wp(36),
    height: wp(36),
    borderRadius: wp(18),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(10),
  },
  title: {
    fontSize: fonts.size.font22,
    fontFamily: fonts.type.semiBold,
  },
  subtitle: {
    marginTop: hp(6),
    fontSize: fonts.size.font13,
    fontFamily: fonts.type.regular,
    textAlign: 'center',
  },
  forgotWrap: {
    marginTop: hp(14),
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: wp(16),
    paddingHorizontal: wp(14),
    paddingVertical: hp(9),
  },
  forgotText: {
    color: '#DC2626',
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
});
