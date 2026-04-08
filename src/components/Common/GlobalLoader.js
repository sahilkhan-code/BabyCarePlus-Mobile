import React from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Modal,
} from 'react-native';
import fonts from '../../theme/fonts';
import { hp, wp } from './HeightWidthRation';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';

export default function GlobalLoader({ visible, message }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.indicatorContainer}>
            <ActivityIndicator size="large" color={colors.blueTheme} />
          </View>
          {message ? (
            <Text style={styles.text}>{message}</Text>
          ) : (
            <Text style={styles.text}>Loading...</Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.whiteFF,
    width: wp(160),
    paddingVertical: hp(24),
    paddingHorizontal: wp(20),
    borderRadius: hp(20),
    alignItems: 'center',
    // Shadow for iOS
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    // Elevation for Android
    elevation: 8,
  },
  indicatorContainer: {
    marginBottom: hp(16),
  },
  text: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    textAlign: 'center',
    lineHeight: hp(20),
  },
});
