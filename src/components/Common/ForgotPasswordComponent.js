import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
} from 'react-native';
import AppInput from './AppInput';
import AppButton from './AppButton';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from './HeightWidthRation';

export default function ForgotPasswordModal({
  visible,
  email,
  setEmail,
  onSubmit,
  onClose,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.box}>
          <Text style={styles.title}>Forgot Password</Text>
          <Text style={styles.subtitle}>
            Enter your registered email to reset your password
          </Text>

          <AppInput
            label="Email"
            placeholder="Enter email"
            value={email}
            onChangeText={setEmail}
            type="email"
          />

          <View style={styles.actions}>
            <AppButton
              title="Cancel"
              variant="secondary"
              onPress={onClose}
              addStyle={styles.btn}
            />
            <AppButton
              title="Send Link"
              onPress={onSubmit}
              addStyle={styles.btn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: hp(20),
  },
  box: {
    backgroundColor: colors.whiteFF,
    borderRadius: 16,
    padding: hp(20),
  },
  title: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    marginBottom: hp(6),
  },
  subtitle: {
    fontSize: fonts.size.font13,
    color: colors.grey71,
    marginBottom: hp(14),
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: hp(16),
  },
  btn: {
    width: wp(120),
    height: hp(40),
  },
});
