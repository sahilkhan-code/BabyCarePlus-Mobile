import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Image, View, ActivityIndicator } from 'react-native';
import { hp } from './HeightWidthRation';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import fonts from '../../theme/fonts';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';

export default function AppButton({
  title,
  onPress,
  addStyle,
  icon,
  iconStyle,
  iconImage,
  textStyle,
  disabled = false,
  loading = false,
}) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <TouchableOpacity
      style={[styles.button, (disabled || loading) ? styles.buttonDisabled : null, addStyle]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled || loading}
    >
      {(icon || iconImage) && (
        <View style={styles.iconWrapper}>
          {iconImage && (
            <Image source={iconImage} style={[styles.icon, iconStyle]} />
          )}

          {icon && (
            <Icon name={icon} style={[styles.icon, iconStyle]} />
          )}
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="small" color={colors.whiteFF} />
      ) : (
        <Text style={[styles.text, textStyle]} numberOfLines={1}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors) => StyleSheet.create({
  button: {
    backgroundColor: colors.blueTheme,
    borderRadius: hp(8),
    height: hp(40),
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  text: {
    color: colors.whiteFF,
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    textAlign: 'center',
  },

  iconWrapper: {
    position: 'absolute',
    left: hp(12),
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  icon: {
    fontSize: hp(20),
  },
});
