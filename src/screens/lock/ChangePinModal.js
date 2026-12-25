import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import PinPad from '../../components/Common/PinPad';
import { getPin, savePin } from '../../services/appLockStorage';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';
import { useAppTheme } from '../../context/AppThemeContext';

export default function ChangePinModal({ visible, onClose }) {
  const { isDark } = useAppTheme();
  const palette = getPalette(isDark);

  const [step, setStep] = useState('verify');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) {
      resetState();
    }
  }, [visible]);

  const resetState = () => {
    setStep('verify');
    setCurrentPin('');
    setNewPin('');
    setPin('');
    setShowPin(false);
    setSaving(false);
  };

  const resetAndClose = () => {
    resetState();
    onClose();
  };

  const title = step === 'verify'
    ? 'Verify Passcode'
    : step === 'new'
      ? 'Set New Passcode'
      : 'Confirm Passcode';

  const subtitle = step === 'verify'
    ? 'Enter your current 4-digit PIN.'
    : step === 'new'
      ? 'Enter your new 4-digit PIN.'
      : 'Re-enter your new 4-digit PIN.';

  const stepIndex = step === 'verify' ? 1 : step === 'new' ? 2 : 3;

  const processPin = async (enteredPin) => {
    if (enteredPin.length !== 4 || saving) {
      return;
    }

    if (step === 'verify') {
      const storedPin = await getPin().catch(() => null);
      if (!storedPin) {
        showAlert({ title: 'Unable to read PIN', message: 'Please retry.' });
        setPin('');
        return;
      }
      if (enteredPin !== storedPin) {
        showAlert({ title: 'Incorrect PIN' });
        setPin('');
        return;
      }

      setCurrentPin(enteredPin);
      setPin('');
      setStep('new');
      return;
    }

    if (step === 'new') {
      if (enteredPin === currentPin) {
        showAlert({
          title: 'Choose a different PIN',
          message: 'New PIN should not match your current PIN.',
        });
        setPin('');
        return;
      }

      setNewPin(enteredPin);
      setPin('');
      setStep('confirm');
      return;
    }

    if (enteredPin !== newPin) {
      showAlert({ title: 'PIN does not match', message: 'Please try again.' });
      setPin('');
      return;
    }

    setSaving(true);
    try {
      await savePin(newPin);
      showAlert({ title: 'Success', message: 'Your PIN has been updated.' });
      resetAndClose();
    } catch {
      setPin('');
      showAlert({ title: 'Could not save PIN', message: 'Please retry.' });
    } finally {
      setSaving(false);
    }
  };

  const onDigitPress = (digit) => {
    if (saving || pin.length >= 4) return;
    const next = `${pin}${digit}`;
    setPin(next);
    if (next.length === 4) {
      processPin(next);
    }
  };

  const onBackspacePress = () => {
    if (saving || !pin.length) return;
    setPin((prev) => prev.slice(0, -1));
  };

  const goBack = () => {
    if (saving) return;
    if (step === 'confirm') {
      setStep('new');
      setPin('');
      return;
    }
    if (step === 'new') {
      setStep('verify');
      setNewPin('');
      setPin('');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={resetAndClose}>
      <LinearGradient colors={palette.backgroundGradient} style={styles.container}>
        <View style={styles.header}>
          <View style={[styles.lockIconWrap, { backgroundColor: palette.actionBg }]}>
            <Icon name="lock-reset" size={wp(28)} color={palette.textPrimary} />
          </View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text>
        </View>

        <View style={styles.stepRow}>
          {[1, 2, 3].map((n) => (
            <View
              key={`step-${n}`}
              style={[
                styles.stepDot,
                { backgroundColor: n <= stepIndex ? palette.stepActive : palette.stepInactive },
              ]}
            />
          ))}
        </View>

        <PinPad
          value={pin}
          isPinVisible={showPin}
          onToggleVisibility={() => setShowPin((prev) => !prev)}
          onDigitPress={onDigitPress}
          onBackspacePress={onBackspacePress}
          disabled={saving}
          palette={palette}
        />

        <View style={styles.footer}>
          {step === 'verify' ? (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: palette.actionBg }]}
              onPress={resetAndClose}
            >
              <Text style={[styles.actionText, { color: palette.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: palette.actionBg }]}
              onPress={goBack}
            >
              <Text style={[styles.actionText, { color: palette.textPrimary }]}>Back</Text>
            </TouchableOpacity>
          )}
        </View>

        {saving ? (
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>Saving PIN...</Text>
        ) : null}
      </LinearGradient>
    </Modal>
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
      stepActive: '#60A5FA',
      stepInactive: '#334155',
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
    stepActive: '#2563EB',
    stepInactive: '#CBD5E1',
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: wp(24),
    justifyContent: 'center',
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
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: wp(6),
    marginTop: hp(14),
  },
  stepDot: {
    width: wp(20),
    height: hp(4),
    borderRadius: 99,
  },
  footer: {
    marginTop: hp(12),
    alignItems: 'center',
  },
  actionBtn: {
    borderRadius: wp(16),
    paddingHorizontal: wp(14),
    paddingVertical: hp(8),
  },
  actionText: {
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
