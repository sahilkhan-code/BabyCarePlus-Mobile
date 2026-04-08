import React from 'react';
import { View, TextInput, StyleSheet, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { hp, wp } from './HeightWidthRation';
import fonts from '../../theme/fonts';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';

export default function AppInput({
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  type = 'default', // default | email | password | profile | number
  addStyle,
  iconName,
  label,
  addStyleContainer,
  keyboardType,
  multiline,
  placeholderTextColor,
}) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const getConfigByType = () => {
    switch (type) {
      case 'email':
        return {
          icon: 'email-outline',
          keyboardType: 'email-address',
          secure: false,
        };
      case 'password':
        return {
          icon: 'lock-outline',
          keyboardType: 'default',
          secure: true,
        };
      case 'profile':
        return {
          icon: 'account-outline',
          keyboardType: 'default',
          secure: false,
        };
      case 'number':
        return {
          icon: 'numeric',
          keyboardType: 'numeric',
          secure: false,
        };
      default:
        return {
          icon: null,
          keyboardType: 'default',
          secure: false,
        };
    }
  };

  const config = getConfigByType();

  return (
    <View style={styles.container}>
      <View style={[styles.inputWrapper, addStyleContainer]}>
        {/* FLOATING / CUT LABEL */}
        {label && (
          <View style={styles.labelWrapper}>
            <Text style={styles.label}>{label}</Text>
          </View>
        )}

        {(iconName || config.icon) && (
          <Icon
            name={iconName || config.icon}
            size={22}
            color={colors.grey71}
            style={styles.icon}
          />
        )}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          keyboardType={keyboardType || config.keyboardType}
          secureTextEntry={secureTextEntry || config.secure}
          style={[styles.input, addStyle]}
          placeholderTextColor={placeholderTextColor || colors.grey88}
          multiline={multiline}
        />
      </View>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const createStyles = (colors) => StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: hp(10),
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 8,
    backgroundColor: colors.whiteFF,
    paddingHorizontal: wp(10),
    height: hp(45),
    position: 'relative',
  },

  /* CUT LABEL */
  labelWrapper: {
    position: 'absolute',
    top: -hp(9),
    left: wp(12),
    paddingHorizontal: wp(6),
    backgroundColor: colors.whiteFF,
    zIndex: 2,
  },

  label: {
    fontSize: fonts.size.font11,
    color: colors.grey71,
    fontFamily: fonts.type.medium,
  },

  icon: {
    marginRight: wp(8),
  },

  input: {
    flex: 1,
    fontSize: fonts.size.font14,
    color: colors.black34,
    height: '100%',
  },
});
