import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { StyleSheet } from 'react-native';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function ActionButton({ title, icon, onPress, backgroundColor = colors.whiteFF }) {
  const isDisabled = typeof onPress !== 'function';

  return (
    <TouchableOpacity
      style={[
        styles.container,
        isDisabled && { opacity: 0.4 },
      ]}
      activeOpacity={0.8}
      onPress={isDisabled ? undefined : onPress}
      disabled={isDisabled}
    >
      <View style={[styles.iconWrapper, { backgroundColor }]}>
        <Image source={icon} resizeMode='contain' style={styles.icon} />
      </View>
      <Text style={styles.title}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: hp(10),
    width: wp(80),
  },
  iconWrapper: {
    width: wp(60),
    height: wp(60),
    borderRadius: wp(30), // Circular
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(8),
  },
  icon: {
    width: hp(28),
    height: hp(28),
  },
  title: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    textAlign: 'center',
  },
});
