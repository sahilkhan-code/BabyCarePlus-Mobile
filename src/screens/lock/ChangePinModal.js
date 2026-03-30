import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Keyboard,
  TouchableOpacity,
} from 'react-native';
import { OtpInput } from 'react-native-otp-entry';

import AppButton from '../../components/Common/AppButton';
import { getPin, savePin } from '../../services/appLockStorage';
import colors from '../../theme/colors';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';

export default function ChangePinModal({ visible, onClose }) {
  const [step, setStep] = useState(1);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const otpRef = useRef(null);

  useEffect(() => {
    if (visible) {
      focusOtp();
    }
  }, [visible]);


  const goNext = async () => {
    if (step === 1) {
      const storedPin = await getPin();
      if (currentPin !== storedPin) {
        showAlert({ title: 'Incorrect PIN' });
        return;
      }

      setCurrentPin('');
      setStep(2);
      focusOtp();
      return;
    }

    if (step === 2) {
      if (newPin.length !== 4) {
        showAlert({ title: 'PIN must be 4 digits' });
        return;
      }

      setStep(3);
      focusOtp();
      return;
    }

    if (step === 3) {
      if (newPin !== confirmPin) {
        showAlert({ title: 'PIN does not match' });
        setConfirmPin('');
        focusOtp();
        return;
      }

      await savePin(newPin);
      showAlert({ title: 'Success', message: 'Your PIN has been updated' });
      resetAndClose();
    }
  };

  const resetAndClose = () => {
    setStep(1);
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    onClose();
  };


  const getTitle = () => {
    if (step === 1) return 'Verify your PIN';
    if (step === 2) return 'Create new PIN';
    return 'Confirm new PIN';
  };

  const getSubtitle = () => {
    if (step === 1) return 'Enter your current security PIN';
    if (step === 2) return 'Choose a new 4-digit PIN';
    return 'Re-enter your new PIN';
  };

  const getValueSetter = () => {
    if (step === 1) return setCurrentPin;
    if (step === 2) return setNewPin;
    return setConfirmPin;
  };


  const focusOtp = () => {
    setTimeout(() => {
      otpRef.current?.focus();
    }, 350);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.sheet}>

          {/* DRAG INDICATOR */}
          <View style={styles.drag} />

          <Text style={styles.title}>{getTitle()}</Text>
          <Text style={styles.subtitle}>{getSubtitle()}</Text>

          <OtpInput
            ref={otpRef}
            key={step}
            numberOfDigits={4}
            // secureTextEntry
            keyboardType="number-pad"
            autoFocus={false}
            onTextChange={getValueSetter()}
            theme={otpTheme}
          />

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={resetAndClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={goNext}>
              <Text style={styles.saveText}>{step === 3 ? 'Save PIN' : 'Continue'}</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.whiteFF,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: wp(24),
    paddingBottom: hp(30),
    elevation: 10,
  },
  drag: {
    width: wp(40),
    height: hp(4),
    borderRadius: 4,
    backgroundColor: colors.greyD1,
    alignSelf: 'center',
    marginBottom: hp(12),
  },
  title: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fonts.size.font13,
    color: colors.grey6A,
    textAlign: 'center',
    marginTop: hp(4),
    marginBottom: hp(20),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(30),
  },

  cancelBtn: {
    flex: 1,
    marginRight: wp(12),
    height: hp(48),
    justifyContent: 'center',
    alignItems: 'center',
  },

  cancelText: {
    fontSize: fonts.size.font14,
    color: colors.redCancel,
    fontFamily: fonts.type.bold,
  },

  saveBtn: {
    flex: 2,
    height: hp(48),
    backgroundColor: colors.blueTheme,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.blueTheme,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },

  saveText: {
    fontSize: fonts.size.font14,
    color: colors.whiteFF,
    fontFamily: fonts.type.bold,
  },
});

/* ---------------- OTP THEME ---------------- */

const otpTheme = {
  containerStyle: {
    justifyContent: 'space-between',
  },
  pinCodeContainerStyle: {
    width: wp(54),
    height: hp(54),
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.greyD1,
    backgroundColor: colors.whiteFF,
    elevation: 3,
  },
  focusedPinCodeContainerStyle: {
    borderColor: colors.blueTheme,
  },
  pinCodeTextStyle: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    color: colors.black34,
  },
};
