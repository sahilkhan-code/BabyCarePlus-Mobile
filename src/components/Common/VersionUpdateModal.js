import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function VersionUpdateModal({
  visible,
  title,
  message,
  isForce = false,
  onCancel,
  onUpdate,
}) {
  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.footer}>
            {!isForce && (
              <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.updateBtn, isForce && styles.fullWidth]} onPress={onUpdate}>
              <Text style={styles.updateText}>Update</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: wp(20),
  },
  card: {
    backgroundColor: colors.whiteFF,
    borderRadius: hp(18),
    padding: wp(20),
  },
  title: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.bold,
    color: colors.black07,
    marginBottom: hp(8),
  },
  message: {
    fontSize: fonts.size.font14,
    color: colors.grey4A,
    fontFamily: fonts.type.regular,
    lineHeight: hp(22),
  },
  footer: {
    marginTop: hp(22),
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelBtn: {
    flex: 1,
    height: hp(44),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(10),
  },
  cancelText: {
    color: colors.redCancel,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font14,
  },
  updateBtn: {
    flex: 1.5,
    height: hp(44),
    borderRadius: hp(12),
    backgroundColor: colors.blueTheme,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullWidth: {
    flex: 1,
  },
  updateText: {
    color: colors.whiteFF,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font14,
  },
});

