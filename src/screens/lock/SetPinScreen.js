import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Keyboard,
} from 'react-native';
import { OtpInput } from 'react-native-otp-entry';

import AppButton from '../../components/Common/AppButton';
import { savePin } from '../../services/appLockStorage';
import { authenticateBiometric } from '../../services/biometric';
import { AuthContext } from '../../context/AuthContext';
import colors from '../../theme/colors';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';

export default function SetPinScreen({ navigation }) {
  const { setIsUnlocked, setLockReady, enableBiometric } =
    useContext(AuthContext);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [useBiometric, setUseBiometric] = useState(false);
  const [loading, setLoading] = useState(false);

  const pinRef = useRef(null);
  const confirmPinRef = useRef(null);

  useEffect(() => {
    // Ensure Enter PIN is focused first
    const timeout = setTimeout(() => {
      pinRef.current?.focus();
    }, 300);

    return () => clearTimeout(timeout);
  }, []);

  const submit = async () => {
    if (pin.length !== 4) {
      return showAlert({ title: 'PIN must be 4 digits' });
    }

    if (pin !== confirmPin) {
      return showAlert({ title: 'PIN does not match' });
    }

    try {
      setLoading(true);

      // 🔐 Save PIN
      await savePin(pin);

      if (useBiometric) {
        const ok = await authenticateBiometric();
        if (ok) {
          await enableBiometric(true);
        } else {
          showAlert({
            title: 'Biometric Failed',
            message: 'You can enable biometric later from settings'
          });
        }
      }

      setLockReady(true);
      setIsUnlocked(true);

    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set Security Pin</Text>

      <Text style={styles.label}>Enter PIN</Text>
      <OtpInput
        ref={pinRef}
        numberOfDigits={4}
        keyboardType="number-pad"
        onTextChange={setPin}
        onFilled={() => {
          confirmPinRef.current?.focus();
        }}
        focusColor={colors.blueTheme}
        theme={otpTheme}
      />

      <Text style={[styles.label, styles.mt]}>Confirm PIN</Text>
      <OtpInput
        ref={confirmPinRef}
        numberOfDigits={4}
        keyboardType="number-pad"
        onTextChange={setConfirmPin}
        onFilled={() => {
          Keyboard.dismiss();
        }}
        focusColor={colors.blueTheme}
        theme={otpTheme}
      />

      {/* 🔐 BIOMETRIC TOGGLE */}
      <View style={styles.biometricRow}>
        <Text style={styles.biometricText}>
          Enable Biometric Unlock
        </Text>
        <Switch
          value={useBiometric}
          onValueChange={setUseBiometric}
          trackColor={{
            false: colors.grey6A,
            true: colors.blueTheme,
          }}
          thumbColor={useBiometric ? colors.blueTheme : colors.grey6A}
        />
      </View>

      <View style={styles.btnWrap}>
        <AppButton
          title={loading ? 'Setting up...' : 'Continue'}
          onPress={submit}
          disabled={loading}
        />
      </View>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundF5F7,
    padding: wp(25),
    justifyContent: 'center',
  },
  title: {
    fontSize: fonts.size.font20,
    fontFamily: fonts.type.semiBold,
    marginBottom: hp(20),
  },
  label: {
    fontSize: fonts.size.font16,
    color: colors.black34,
    marginBottom: hp(8),
    fontFamily: fonts.type.regular,
  },
  mt: {
    marginTop: hp(20),
  },
  biometricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(30),
    height: hp(40),
    paddingHorizontal: wp(16),
    borderRadius: 10,
    backgroundColor: colors.whiteFF,
    borderWidth: 1,
    borderColor: colors.greyD1,
    elevation: 2,
  },
  biometricText: {
    fontSize: fonts.size.font16,
    color: colors.black34,
    fontFamily: fonts.type.regular,
    marginTop: hp(3),
  },
  btnWrap: {
    marginTop: hp(30),
  },
});

const otpTheme = {
  containerStyle: {
    justifyContent: 'space-between',
  },
  pinCodeContainerStyle: {
    width: wp(50),
    height: hp(50),
    borderRadius: wp(10),
    borderWidth: 1,
    borderColor: colors.greyD1,
    backgroundColor: colors.whiteFF,
    elevation: 2,
  },
  focusedPinCodeContainerStyle: {
    borderColor: colors.blueTheme,
  },
  pinCodeTextStyle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.regular,
    color: colors.black34,
    marginTop: hp(3),
  },
};
