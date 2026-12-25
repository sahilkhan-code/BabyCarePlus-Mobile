import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import PinPad from '../../components/Common/PinPad';
import { savePin } from '../../services/appLockStorage';
import { authenticateBiometric } from '../../services/biometric';
import { AuthContext } from '../../context/AuthContext';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';
import { useAppTheme } from '../../context/AppThemeContext';

export default function SetPinScreen() {
  const { setIsUnlocked, setLockReady, enableBiometric } =
    useContext(AuthContext);
  const { isDark } = useAppTheme();

  const [stage, setStage] = useState('enter');
  const [firstPin, setFirstPin] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [useBiometric, setUseBiometric] = useState(false);
  const [loading, setLoading] = useState(false);

  const isConfirmStage = stage === 'confirm';
  const palette = getPalette(isDark);

  const title = isConfirmStage ? 'Confirm Passcode' : 'Set Passcode';
  const subtitle = isConfirmStage
    ? 'Re-enter your 4-digit PIN.'
    : 'Enter a 4-digit PIN to secure the app.';

  const handlePinComplete = async (enteredPin) => {
    if (enteredPin.length !== 4 || loading) {
      return;
    }

    if (!isConfirmStage) {
      setFirstPin(enteredPin);
      setPin('');
      setStage('confirm');
      return;
    }

    if (enteredPin !== firstPin) {
      showAlert({ title: 'PIN does not match', message: 'Please try again.' });
      setPin('');
      return;
    }

    await submit(enteredPin);
  };

  const onDigitPress = (digit) => {
    if (loading || pin.length >= 4) return;
    const next = `${pin}${digit}`;
    setPin(next);
    if (next.length === 4) {
      handlePinComplete(next);
    }
  };

  const onBackspacePress = () => {
    if (loading || !pin.length) return;
    setPin((prev) => prev.slice(0, -1));
  };

  const submit = async (finalPin) => {
    try {
      setLoading(true);
      await savePin(finalPin);

      if (useBiometric) {
        const ok = await authenticateBiometric();
        if (ok) {
          await enableBiometric(true);
        } else {
          await enableBiometric(false);
          showAlert({
            title: 'Biometric setup skipped',
            message: 'You can enable biometric later from Settings.',
          });
        }
      }

      setLockReady(true);
      setIsUnlocked(true);
    } catch {
      setPin('');
      showAlert({ title: 'Could not finish PIN setup', message: 'Please retry.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.lockIconWrap, { backgroundColor: palette.actionBg }]}>
          <Icon name="lock-outline" size={wp(30)} color={palette.textPrimary} />
        </View>
        <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text>
      </View>

      <PinPad
        value={pin}
        isPinVisible={showPin}
        onToggleVisibility={() => setShowPin((prev) => !prev)}
        onDigitPress={onDigitPress}
        onBackspacePress={onBackspacePress}
        disabled={loading}
        palette={palette}
      />

      <View style={[styles.biometricRow, { backgroundColor: palette.panelBg, borderColor: palette.panelBorder }]}>
        <View style={styles.biometricCopy}>
          <Text style={[styles.biometricTitle, { color: palette.textPrimary }]}>Enable Biometric Unlock</Text>
          <Text style={[styles.biometricHint, { color: palette.textMuted }]}>
            Use fingerprint or face after PIN setup.
          </Text>
        </View>
        <Switch
          value={useBiometric}
          onValueChange={setUseBiometric}
          trackColor={{ false: '#475569', true: '#2563EB' }}
          thumbColor={useBiometric ? '#93C5FD' : '#94A3B8'}
        />
      </View>

      {isConfirmStage ? (
        <TouchableOpacity
          onPress={() => {
            if (loading) return;
            setStage('enter');
            setFirstPin('');
            setPin('');
          }}
          style={[styles.backAction, { backgroundColor: palette.actionBg }]}
        >
          <Icon name="arrow-left" size={wp(16)} color={palette.textPrimary} />
          <Text style={[styles.backText, { color: palette.textPrimary }]}>Back</Text>
        </TouchableOpacity>
      ) : null}

      {loading ? (
        <Text style={[styles.loadingText, { color: palette.textMuted }]}>Saving PIN...</Text>
      ) : null}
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
      panelBg: '#0F172A',
      panelBorder: '#1E293B',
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
    panelBg: '#F1F5F9',
    panelBorder: '#CBD5E1',
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: wp(24),
    // paddingTop: hp(70),
    // paddingBottom: hp(24),
    // borderWidth: 1,
    // borderColor: 'red',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
  },
  lockIconWrap: {
    width: wp(46),
    height: wp(46),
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
  biometricRow: {
    marginTop: hp(14),
    borderRadius: wp(14),
    borderWidth: 1,
    paddingHorizontal: wp(12),
    paddingVertical: hp(10),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  biometricCopy: {
    flex: 1,
    paddingRight: wp(10),
  },
  biometricTitle: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
  },
  biometricHint: {
    marginTop: hp(2),
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.regular,
  },
  backAction: {
    marginTop: hp(12),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(14),
    paddingVertical: hp(8),
    borderRadius: wp(16),
  },
  backText: {
    marginLeft: wp(6),
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
  },
  loadingText: {
    marginTop: hp(10),
    textAlign: 'center',
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.regular,
  },
});
