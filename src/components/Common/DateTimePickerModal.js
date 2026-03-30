import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import AppButton from '../Common/AppButton';
import CustomDateTimePicker from './CustomDateTimePicker';
import { hp, wp } from '../Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import colors from '../../theme/colors';

export default function DateTimePickerModal({
  visible,
  value,
  onChange,
  onClose,
}) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Select Date & Time</Text>

          {/* YOUR CUSTOM PICKER */}
          <CustomDateTimePicker
            value={value}
            onChange={onChange}
          />

          <View style={styles.footer}>
            <AppButton title="Done" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: colors.whiteFF,
    padding: wp(16),
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  title: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    marginBottom: hp(12),
  },
  footer: {
    marginTop: hp(12),
  },
});
