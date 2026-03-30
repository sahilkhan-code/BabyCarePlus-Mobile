import React, { useEffect, useState, useContext, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { OtpInput } from 'react-native-otp-entry';

import AppButton from '../../components/Common/AppButton';
import { authenticateBiometric } from '../../services/biometric';
import { getPin, clearAppLock } from '../../services/appLockStorage';
import { AuthContext } from '../../context/AuthContext';
import colors from '../../theme/colors';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';

export default function PinUnlockScreen() {
  const { setIsUnlocked, logout, biometricEnabled } =
    useContext(AuthContext);

  const [pin, setPin] = useState('');
  const [biometricTried, setBiometricTried] = useState(false);

  const pinRef = useRef(null);

  /* ---------------- AUTO BIOMETRIC (OPTIONAL) ---------------- */

  useEffect(() => {
    const runBiometric = async () => {
      if (!biometricEnabled) {
        focusPin();
        return;
      }

      const ok = await authenticateBiometric();
      if (ok) {
        setIsUnlocked(true);
      } else {
        setBiometricTried(true);
        focusPin();
      }
    };

    runBiometric();
  }, []);

  const focusPin = () => {
    setTimeout(() => {
      pinRef.current?.focus();
    }, 300);
  };

  /* ---------------- PIN UNLOCK ---------------- */

  const unlockWithPin = async () => {
    const storedPin = await getPin();

    if (pin === storedPin) {
      setIsUnlocked(true);
    } else {
      showAlert({ title: 'Incorrect PIN' });
      setPin('');
      focusPin();
    }
  };

  /* ---------------- FORGOT PIN ---------------- */

  const forgotPin = async () => {
    await clearAppLock();
    logout();
  };

  const isPinComplete = pin.length === 4;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {biometricTried ? 'Enter PIN' : 'Unlock App'}
      </Text>

      <OtpInput
        ref={pinRef}
        numberOfDigits={4}
        keyboardType="number-pad"
        secureTextEntry
        onTextChange={setPin}
        focusColor={colors.blueTheme}
        theme={otpTheme}
      />

      <View style={styles.buttonWrap}>
        <AppButton
          title="Forgot PIN"
          variant="danger"
          onPress={forgotPin}
          addStyle={styles.buttonForgotPin}
        />

        <AppButton
          title="Unlock"
          onPress={unlockWithPin}
          disabled={!isPinComplete}
          addStyle={[
            styles.buttonUnlock,
            !isPinComplete && styles.buttonDisabled,
          ]}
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
    textAlign: 'center',
    marginBottom: hp(30),
  },
  buttonWrap: {
    marginTop: hp(35),
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonForgotPin: {
    width: wp(140),
    backgroundColor: colors.redC1,
  },
  buttonUnlock: {
    width: wp(140),
  },
  buttonDisabled: {
    opacity: 0.5,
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
