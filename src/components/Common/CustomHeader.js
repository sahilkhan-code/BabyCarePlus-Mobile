import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import { DrawerActions } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hp, wp } from './HeightWidthRation';
import images from '../../utils/images';
import fonts from '../../theme/fonts';
import { useThemedStyles } from '../../context/AppThemeContext';

export default function CustomHeader({
  navigation,
  isHome = false,
  title,
  rightIcon = true,
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        {/* LEFT SLOT */}
        <View style={styles.sideSlotLeft}>
          {!isHome ? (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Image source={images.back} style={styles.backIcon} />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconPlaceholderSmall} />
          )}
        </View>

        {/* CENTER */}
        <View style={styles.center}>
          {isHome ? (
            <View>
              <Image source={images.babyCare} style={styles.logo} />
              <Text style={styles.subTitle}>by OpsRiver Tech</Text>
            </View>
          ) : (
            <Text style={styles.title}>{title}</Text>
          )}
        </View>

        {/* RIGHT SLOT */}
        <View style={styles.sideSlotRight}>
          {rightIcon ? (
            <TouchableOpacity
              onPress={() =>
                navigation.dispatch(DrawerActions.openDrawer())
              }
            >
              <Image source={images.menu} style={styles.menuIcon} />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconPlaceholderLarge} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ================= STYLES ================= */

const createStyles = (colors) => StyleSheet.create({
  safeArea: {
    backgroundColor: colors.whiteFF,
    borderBottomWidth: 1,
    borderColor: colors.grey247,
    elevation:4
  },

  container: {
    height: hp(60),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.whiteFF,
  },

  /* SIDE SLOTS */
  sideSlotLeft: {
    width: wp(60),
    paddingLeft: wp(16),
  },

  sideSlotRight: {
    width: wp(60),
    alignItems: 'flex-end',
    paddingRight: wp(16),
  },

  /* CENTER */
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* TEXT */
  title: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },

  subTitle: {
    fontSize: fonts.size.font10,
    textAlign: 'right',
    color: colors.green,
    fontFamily: fonts.type.regular,
    marginTop: -10,
  },

  /* ICONS */
  backIcon: {
    width: hp(18),
    height: hp(18),
    resizeMode: 'contain',
  },

  menuIcon: {
    width: hp(22),
    height: hp(22),
    resizeMode: 'contain',
  },

  logo: {
    height: hp(40),
    width: hp(120),
    resizeMode: 'contain',
  },

  /* PLACEHOLDERS */
  iconPlaceholderSmall: {
    width: hp(18),
    height: hp(18),
  },

  iconPlaceholderLarge: {
    width: hp(22),
    height: hp(22),
  },
});
